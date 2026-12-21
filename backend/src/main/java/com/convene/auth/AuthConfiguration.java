package com.convene.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import static com.convene.auth.AuthModels.*;

@Configuration
class AuthConfiguration implements WebMvcConfigurer {
    private final AccessControl access;

    AuthConfiguration(AccessControl access) {
        this.access = access;
    }

    @Bean
    static PasswordEncoder passwordEncoder() {
        return Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
                if (request.getMethod().equals("OPTIONS")) return true;
                response.setHeader("Cache-Control", "no-store");
                if (!request.getMethod().equals("GET") && !"XMLHttpRequest".equals(request.getHeader("X-Requested-With"))) {
                    throw AccessControl.forbidden();
                }
                String path = String.valueOf(request.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE));
                if (path.equals("/api/health") || path.startsWith("/api/auth/")) return true;
                access.requireSession();
                if (path.equals("/api/admin") || path.startsWith("/api/admin/")) access.requireRole(Role.Admin);
                return true;
            }
        }).addPathPatterns("/api/**");
    }
}

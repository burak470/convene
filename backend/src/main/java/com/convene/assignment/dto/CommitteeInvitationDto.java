package com.convene.assignment.dto;

import java.time.LocalDateTime;

/** A program committee invitation the chair sent that is still pending or was declined. */
public record CommitteeInvitationDto(
        int reviewerId,
        String firstName,
        String lastName,
        String email,
        String affiliation,
        String status,
        LocalDateTime invitedAt,
        LocalDateTime respondedAt
) {}

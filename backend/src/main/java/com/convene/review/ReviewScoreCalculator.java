package com.convene.review;

import com.convene.review.ReviewDtos.ConferenceCriterionResponse;
import com.convene.review.ReviewDtos.CriterionScoreInput;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Single Responsibility: validates submitted per-criterion integer scores against a conference's
 * Review_Criterion definitions and computes the composite review score.
 */
@Component
public class ReviewScoreCalculator {

    public Map<Integer, Integer> validateForDraft(
            List<ConferenceCriterionResponse> criteria,
            List<CriterionScoreInput> inputs
    ) {
        Map<Integer, Integer> validated = new LinkedHashMap<>();
        if (inputs == null || inputs.isEmpty()) {
            return validated;
        }
        Map<Integer, ConferenceCriterionResponse> byId = criteria.stream()
                .collect(Collectors.toMap(ConferenceCriterionResponse::criterionId, Function.identity()));

        for (CriterionScoreInput input : inputs) {
            ConferenceCriterionResponse def = byId.get(input.criterionId());
            if (def == null) {
                throw new IllegalArgumentException(
                        "Criterion #" + input.criterionId() + " does not belong to this paper's conference."
                );
            }
            validateRange(def, input.score());
            validated.put(def.criterionId(), input.score());
        }
        return validated;
    }

    public Map<Integer, Integer> validateForFinal(
            List<ConferenceCriterionResponse> criteria,
            List<CriterionScoreInput> inputs
    ) {
        if (criteria.isEmpty()) {
            return Map.of();
        }
        if (inputs == null || inputs.isEmpty()) {
            throw new IllegalArgumentException("Scores for all conference review criteria are required.");
        }

        Map<Integer, Integer> validated = validateForDraft(criteria, inputs);
        for (ConferenceCriterionResponse def : criteria) {
            if (!validated.containsKey(def.criterionId())) {
                throw new IllegalArgumentException(
                        "Missing score for required review criterion '" + def.name()
                                + "' (" + def.minScore() + ".." + def.maxScore() + ")."
                );
            }
        }
        return validated;
    }

    public BigDecimal computeOverallScore(Map<Integer, Integer> validatedScores) {
        if (validatedScores == null || validatedScores.isEmpty()) {
            throw new IllegalArgumentException("At least one criterion score is required.");
        }
        long sum = validatedScores.values().stream().mapToLong(Integer::longValue).sum();
        return BigDecimal.valueOf(sum)
                .divide(BigDecimal.valueOf(validatedScores.size()), 2, RoundingMode.HALF_UP);
    }

    /**
     * Projects a criterion score onto legacy 1..5 Review columns only when the value fits the
     * existing CHECK (BETWEEN 1 AND 5) constraint; otherwise returns null so custom ranges (e.g. 1..10)
     * never fail legacy check constraints.
     */
    public Integer toLegacyFivePointScore(Integer score) {
        if (score == null || score < 1 || score > 5) {
            return null;
        }
        return score;
    }

    private void validateRange(ConferenceCriterionResponse def, int score) {
        if (score < def.minScore() || score > def.maxScore()) {
            throw new IllegalArgumentException(
                    "Score " + score + " for criterion '" + def.name() + "' must be between "
                            + def.minScore() + " and " + def.maxScore() + "."
            );
        }
    }
}

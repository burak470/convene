package com.convene.sponsorship.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PackageCatalogDto(
   int packageId,
   String packageType,
   String description,
   BigDecimal packageCost,
   int conferenceId,
   String conferenceName,
   LocalDate startDate,
   LocalDate endDate,
   boolean hasNamingRights,
   String benefits,
   int approvedSponsors,
   Integer spotsRemaining

){}
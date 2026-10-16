package com.booking.order_service.validation;

import com.booking.order_service.service.HotelValidationService;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class HotelExistsValidator implements ConstraintValidator<HotelExists, Long> {

    private final HotelValidationService hotelValidationService;

    @Override
    public void initialize(HotelExists constraintAnnotation) {
    }

    @Override
    public boolean isValid(Long hotelId, ConstraintValidatorContext context) {
        if (hotelId == null) {
            return true;
        }

        try {
            boolean exists = hotelValidationService.validateHotelExists(hotelId);
            if (!exists) {
                context.disableDefaultConstraintViolation();
                context.buildConstraintViolationWithTemplate("Hotel with ID " + hotelId + " does not exist")
                        .addConstraintViolation();
            }
            return exists;
        } catch (Exception e) {
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate("Failed to validate hotel existence: " + e.getMessage())
                    .addConstraintViolation();
            return false;
        }
    }
}


















package com.booking.order_service.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.*;

@Documented
@Constraint(validatedBy = HotelExistsValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface HotelExists {
    String message() default "Hotel does not exist";
    Class<?>[] groups() default {};
    Class<? extends Payload>[] payload() default {};
}


















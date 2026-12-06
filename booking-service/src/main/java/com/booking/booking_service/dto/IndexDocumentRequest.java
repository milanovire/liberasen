package com.booking.booking_service.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class IndexDocumentRequest {

    @NotBlank(message = "Document id is required")
    private String id;

    private String title;

    private String content;

    private Map<String, String> fields;
}

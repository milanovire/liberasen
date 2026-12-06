package com.booking.booking_service.controller;

import com.booking.booking_service.dto.IndexDocumentRequest;
import com.booking.booking_service.dto.SearchResultItem;
import com.booking.booking_service.dto.SearchStatsResponse;
import com.booking.booking_service.service.SearchService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
@Slf4j
public class SearchController {

    private final SearchService searchService;

    @GetMapping
    public ResponseEntity<Page<SearchResultItem>> search(
            @RequestParam String q,
            @RequestParam(required = false) String field,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) throws IOException {

        log.info("Searching documents: query='{}', field='{}', page={}, size={}", q, field, page, size);
        int safeSize = Math.min(Math.max(size, 1), 100);
        int safePage = Math.max(page, 0);
        Page<SearchResultItem> response = searchService.search(q, field, safePage, safeSize);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/stats")
    public ResponseEntity<SearchStatsResponse> getStats() throws IOException {
        log.info("Getting search index stats");
        return ResponseEntity.ok(searchService.getStats());
    }

    @PostMapping("/documents")
    public ResponseEntity<Void> indexDocument(@Valid @RequestBody IndexDocumentRequest request) throws IOException {
        log.info("Indexing document: {}", request.getId());
        searchService.indexDocument(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PutMapping("/documents/{id}")
    public ResponseEntity<Void> updateDocument(
            @PathVariable String id,
            @Valid @RequestBody IndexDocumentRequest request) throws IOException {

        log.info("Updating document: {}", id);
        request.setId(id);
        searchService.indexDocument(request);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/documents/{id}")
    public ResponseEntity<Void> deleteDocument(@PathVariable String id) throws IOException {
        log.info("Deleting document from index: {}", id);
        searchService.deleteDocument(id);
        return ResponseEntity.noContent().build();
    }
}

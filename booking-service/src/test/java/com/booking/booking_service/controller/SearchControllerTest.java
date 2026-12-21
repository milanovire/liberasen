package com.booking.booking_service.controller;

import com.booking.booking_service.dto.IndexDocumentRequest;
import com.booking.booking_service.dto.SearchResultItem;
import com.booking.booking_service.dto.SearchStatsResponse;
import com.booking.booking_service.service.SearchService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SearchControllerTest {

    @Mock
    private SearchService searchService;

    private SearchController controller;

    @BeforeEach
    void setUp() {
        controller = new SearchController(searchService);
    }

    @Test
    void searchClampsPageAndSize() throws Exception {
        Page<SearchResultItem> page = new PageImpl<>(List.of());
        when(searchService.search("q", null, 0, 100)).thenReturn(page);

        var result = controller.search("q", null, -5, 500);

        assertThat(result.getStatusCode().value()).isEqualTo(200);
        verify(searchService).search("q", null, 0, 100);
    }

    @Test
    void searchWithField() throws Exception {
        when(searchService.search(eq("q"), eq("title"), eq(2), eq(10)))
                .thenReturn(new PageImpl<>(List.of()));
        controller.search("q", "title", 2, 10);
        verify(searchService).search("q", "title", 2, 10);
    }

    @Test
    void getStats() throws Exception {
        when(searchService.getStats()).thenReturn(SearchStatsResponse.builder().numDocs(3L).build());
        assertThat(controller.getStats().getBody().getNumDocs()).isEqualTo(3L);
    }

    @Test
    void indexDocument() throws Exception {
        IndexDocumentRequest req = IndexDocumentRequest.builder().id("doc1").build();
        var result = controller.indexDocument(req);
        assertThat(result.getStatusCode().value()).isEqualTo(201);
        verify(searchService).indexDocument(req);
    }

    @Test
    void updateDocumentOverridesId() throws Exception {
        IndexDocumentRequest req = IndexDocumentRequest.builder().id("other").title("t").build();
        var result = controller.updateDocument("doc9", req);
        assertThat(result.getStatusCode().value()).isEqualTo(200);
        assertThat(req.getId()).isEqualTo("doc9");
        verify(searchService).indexDocument(req);
    }

    @Test
    void deleteDocument() throws Exception {
        var result = controller.deleteDocument("doc1");
        assertThat(result.getStatusCode().value()).isEqualTo(204);
        verify(searchService).deleteDocument("doc1");
    }
}

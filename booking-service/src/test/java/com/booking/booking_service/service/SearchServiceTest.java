package com.booking.booking_service.service;

import com.booking.booking_service.dto.IndexDocumentRequest;
import com.booking.booking_service.dto.SearchResultItem;
import org.apache.lucene.analysis.standard.StandardAnalyzer;
import org.apache.lucene.index.IndexWriter;
import org.apache.lucene.index.IndexWriterConfig;
import org.apache.lucene.store.ByteBuffersDirectory;
import org.apache.lucene.store.Directory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SearchServiceTest {

    private Directory directory;
    private IndexWriter indexWriter;
    private SearchService searchService;

    @BeforeEach
    void setUp() throws Exception {
        directory = new ByteBuffersDirectory();
        indexWriter = new IndexWriter(directory, new IndexWriterConfig(new StandardAnalyzer()));
        searchService = new SearchService(indexWriter, directory, new StandardAnalyzer());
        searchService.init();
    }

    @AfterEach
    void tearDown() throws Exception {
        searchService.close();
        indexWriter.close();
        directory.close();
    }

    private IndexDocumentRequest doc(String id, String title, String content) {
        return IndexDocumentRequest.builder()
                .id(id)
                .title(title)
                .content(content)
                .fields(Map.of("city", "Paris"))
                .build();
    }

    @Test
    void indexAndSearch() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "Luxury stay in Paris"));

        Page<SearchResultItem> result = searchService.search("Grand", null, 0, 10);

        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getId()).isEqualTo("hotel:1");
        assertThat(result.getContent().get(0).getFields()).containsKey("city");
    }

    @Test
    void searchBySpecificField() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "Luxury stay"));

        Page<SearchResultItem> result = searchService.search("Paris", "city", 0, 10);

        assertThat(result.getContent()).hasSize(1);
    }

    @Test
    void searchPagination() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Alpha Hotel", "first"));
        searchService.indexDocument(doc("hotel:2", "Beta Hotel", "second"));

        Page<SearchResultItem> page0 = searchService.search("Hotel", null, 0, 1);
        Page<SearchResultItem> page1 = searchService.search("Hotel", null, 1, 1);

        assertThat(page0.getContent()).hasSize(1);
        assertThat(page1.getContent()).hasSize(1);
        assertThat(page0.getTotalElements()).isEqualTo(2);
    }

    @Test
    void invalidQueryThrows() {
        assertThatThrownBy(() -> searchService.search("(((", null, 0, 10))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void deleteDocument() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "content"));
        searchService.deleteDocument("hotel:1");

        assertThat(searchService.search("Grand", null, 0, 10).getContent()).isEmpty();
    }

    @Test
    void deleteByIdPrefix() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "content"));
        searchService.indexDocument(doc("other:1", "Other Doc", "content"));

        searchService.deleteByIdPrefix("hotel:");

        assertThat(searchService.search("Grand", null, 0, 10).getContent()).isEmpty();
        assertThat(searchService.search("Other", null, 0, 10).getContent()).hasSize(1);
    }

    @Test
    void updateDocumentReplacesExisting() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "old content"));
        searchService.indexDocument(doc("hotel:1", "Grand Hotel Renamed", "new content"));

        Page<SearchResultItem> result = searchService.search("Renamed", null, 0, 10);
        assertThat(result.getContent()).hasSize(1);
        assertThat(searchService.search("Grand Hotel", "title", 0, 10).getTotalElements()).isEqualTo(1);
    }

    @Test
    void getStats() throws Exception {
        searchService.indexDocument(doc("hotel:1", "Grand Hotel", "content"));

        var stats = searchService.getStats();

        assertThat(stats.getNumDocs()).isGreaterThanOrEqualTo(1);
        assertThat(stats.getIndexPath()).isNotBlank();
    }
}

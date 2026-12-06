package com.booking.booking_service.service;

import com.booking.booking_service.dto.IndexDocumentRequest;
import com.booking.booking_service.dto.SearchResultItem;
import com.booking.booking_service.dto.SearchStatsResponse;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.apache.lucene.analysis.Analyzer;
import org.apache.lucene.document.Document;
import org.apache.lucene.document.Field;
import org.apache.lucene.document.StringField;
import org.apache.lucene.document.TextField;
import org.apache.lucene.index.DirectoryReader;
import org.apache.lucene.index.IndexableField;
import org.apache.lucene.index.IndexWriter;
import org.apache.lucene.index.Term;
import org.apache.lucene.queryparser.classic.ParseException;
import org.apache.lucene.queryparser.classic.QueryParser;
import org.apache.lucene.search.IndexSearcher;
import org.apache.lucene.search.PrefixQuery;
import org.apache.lucene.search.Query;
import org.apache.lucene.search.ScoreDoc;
import org.apache.lucene.search.TopDocs;
import org.apache.lucene.store.Directory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Slf4j
public class SearchService {

    static final String ID_FIELD = "id";
    static final String TITLE_FIELD = "title";
    static final String CONTENT_FIELD = "content";
    static final String ALL_FIELD = "_all";

    private final IndexWriter indexWriter;
    private final Directory directory;
    private final Analyzer analyzer;

    private volatile IndexSearcher searcher;

    public SearchService(IndexWriter indexWriter, Directory directory, Analyzer analyzer) {
        this.indexWriter = indexWriter;
        this.directory = directory;
        this.analyzer = analyzer;
    }

    @PostConstruct
    void init() throws IOException {
        refreshSearcher();
    }

    @PreDestroy
    void close() throws IOException {
        IndexSearcher current = this.searcher;
        if (current != null) {
            current.getIndexReader().close();
        }
    }

    public void indexDocument(IndexDocumentRequest request) throws IOException {
        Document doc = toLuceneDocument(request);
        indexWriter.updateDocument(new Term(ID_FIELD, request.getId()), doc);
        indexWriter.commit();
        refreshSearcher();
        log.info("Indexed document: {}", request.getId());
    }

    public void deleteDocument(String id) throws IOException {
        indexWriter.deleteDocuments(new Term(ID_FIELD, id));
        indexWriter.commit();
        refreshSearcher();
        log.info("Deleted document from index: {}", id);
    }

    public void deleteByIdPrefix(String idPrefix) throws IOException {
        indexWriter.deleteDocuments(new PrefixQuery(new Term(ID_FIELD, idPrefix)));
        indexWriter.commit();
        refreshSearcher();
        log.info("Deleted documents with id prefix: {}", idPrefix);
    }

    public Page<SearchResultItem> search(String query, String field, int page, int size) throws IOException {
        QueryParser queryParser = new QueryParser(field != null && !field.isBlank() ? field : ALL_FIELD, analyzer);
        queryParser.setDefaultOperator(QueryParser.Operator.OR);
        Query luceneQuery;
        try {
            luceneQuery = queryParser.parse(query);
        } catch (ParseException e) {
            throw new IllegalArgumentException("Invalid search query: " + e.getMessage(), e);
        }

        IndexSearcher currentSearcher = this.searcher;
        int offset = page * size;
        TopDocs topDocs = currentSearcher.search(luceneQuery, offset + size);

        List<SearchResultItem> results = new ArrayList<>();
        ScoreDoc[] hits = topDocs.scoreDocs;
        for (int i = offset; i < Math.min(hits.length, offset + size); i++) {
            Document doc = currentSearcher.storedFields().document(hits[i].doc);
            results.add(SearchResultItem.builder()
                    .id(doc.get(ID_FIELD))
                    .score(hits[i].score)
                    .fields(extractStoredFields(doc))
                    .build());
        }

        return new PageImpl<>(results, PageRequest.of(page, size), topDocs.totalHits.value);
    }

    public SearchStatsResponse getStats() throws IOException {
        IndexSearcher currentSearcher = this.searcher;
        return SearchStatsResponse.builder()
                .numDocs(currentSearcher.getIndexReader().numDocs())
                .maxDoc(currentSearcher.getIndexReader().maxDoc())
                .indexPath(directory.toString())
                .build();
    }

    private synchronized void refreshSearcher() throws IOException {
        DirectoryReader reader;

        if (DirectoryReader.indexExists(directory)){
            reader = DirectoryReader.open(directory);
        }
        else {
            reader = DirectoryReader.open((indexWriter));
        }

        IndexSearcher newSearcher = new IndexSearcher(reader);

        IndexSearcher oldSearcher = this.searcher;
        this.searcher = newSearcher;

        if(oldSearcher != null){
            oldSearcher.getIndexReader().close();
        }

    }

    private Document toLuceneDocument(IndexDocumentRequest request) {
        Document doc = new Document();
        doc.add(new StringField(ID_FIELD, request.getId(), Field.Store.YES));

        StringBuilder allText = new StringBuilder();
        appendText(doc, allText, TITLE_FIELD, request.getTitle());
        appendText(doc, allText, CONTENT_FIELD, request.getContent());

        if (request.getFields() != null) {
            request.getFields().forEach((name, value) -> appendText(doc, allText, name, value));
        }

        doc.add(new TextField(ALL_FIELD, allText.toString(), Field.Store.NO));
        return doc;
    }

    private void appendText(Document doc, StringBuilder allText, String name, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        doc.add(new TextField(name, value, Field.Store.YES));
        if (allText.length() > 0) {
            allText.append(' ');
        }
        allText.append(value);
    }

    private Map<String, String> extractStoredFields(Document doc) {
        Map<String, String> fields = new HashMap<>();
        for (IndexableField field : doc.getFields()) {
            if (!field.fieldType().stored() || ID_FIELD.equals(field.name())) {
                continue;
            }
            fields.put(field.name(), field.stringValue());
        }
        return fields;
    }
}

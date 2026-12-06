package com.booking.booking_service.config;

import org.apache.lucene.analysis.Analyzer;
import org.apache.lucene.analysis.standard.StandardAnalyzer;
import org.apache.lucene.index.IndexWriter;
import org.apache.lucene.index.IndexWriterConfig;
import org.apache.lucene.store.Directory;
import org.apache.lucene.store.FSDirectory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class LuceneConfig {

    @Bean(destroyMethod = "close")
    public Directory luceneDirectory(@Value("${search.index.path:./lucene-index}") String indexPath) throws IOException {
        Path path = Paths.get(indexPath);
        Files.createDirectories(path);
        return FSDirectory.open(path);
    }

    @Bean(destroyMethod = "close")
    public IndexWriter luceneIndexWriter(Directory luceneDirectory) throws IOException {
        IndexWriterConfig config = new IndexWriterConfig(luceneAnalyzer());
        return new IndexWriter(luceneDirectory, config);
    }

    @Bean(destroyMethod = "close")
    public Analyzer luceneAnalyzer() {
        return new StandardAnalyzer();
    }
}

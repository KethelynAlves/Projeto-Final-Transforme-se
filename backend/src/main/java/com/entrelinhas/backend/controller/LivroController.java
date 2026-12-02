package com.entrelinhas.backend.controller;

import com.entrelinhas.backend.model.Livro;
import com.entrelinhas.backend.repository.LivroRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/livros")
@CrossOrigin(origins = "*")
public class LivroController {

    @Autowired
    private LivroRepository repository;

    @GetMapping
    public List<Livro> listarTodos() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Livro> buscarPorId(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Livro> cadastrar(@RequestBody Livro novoLivro) {
        if (novoLivro.getStatus() == null || novoLivro.getStatus().isBlank()) {
            novoLivro.setStatus("Não iniciado");
        }
        if (novoLivro.getCapaUrl() == null || novoLivro.getCapaUrl().isBlank()) {
            novoLivro.setCapaUrl("img/logo/icone.png");
        }
        Livro salvo = repository.save(novoLivro);
        return ResponseEntity.status(HttpStatus.CREATED).body(salvo);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Livro> atualizarStatus(@PathVariable Long id, @RequestBody String novoStatus) {
        return repository.findById(id)
                .map(livro -> {
                    livro.setStatus(novoStatus.replace("\"", ""));
                    return ResponseEntity.ok(repository.save(livro));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
# Entrelinhas

Projeto final do curso de programação front-end com tema de clube do livro, desenvolvido para gerenciar leituras, explorar o catálogo, organizar a estante pessoal, cadastrar novos livros e registrar avaliações.

## Funcionalidades

* Explorar catálogo de livros com busca e filtro por categoria
* Gerenciar a estante pessoal com filtros e ciclo de status de leitura
* Cadastrar novos livros na aplicação
* Avaliar e comentar livros no modal de detalhes (com conta logada)
* Acessar o site em modo visitante caso o back-end esteja off-line

## Como rodar e testar

### 1. Back-end (Spring Boot + H2)

Na pasta raiz do projeto back-end (onde fica o `pom.xml`), rode um dos comandos abaixo para baixar as dependências e iniciar o servidor com o banco H2:

**Linux / macOS:**
```bash
./mvnw spring-boot:run

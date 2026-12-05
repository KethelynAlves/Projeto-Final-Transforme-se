# Entrelinhas

Projeto final do curso de programação front-end com tema de clube do livro, desenvolvido para gerenciar leituras, explorar o catálogo, organizar a estante pessoal, cadastrar novos livros e registrar avaliações.

## Funcionalidades

* Explorar catálogo de livros com busca e filtro por categoria
* Gerenciar a estante pessoal com filtros e ciclo de status de leitura
* Cadastrar novos livros na aplicação
* Avaliar e comentar livros no modal de detalhes (com conta logada)
* Acessar o site em modo visitante caso o back-end esteja off-line

## Pré-requisito (Java / JDK)

Para rodar o back-end em Spring Boot, é necessário ter um **JDK** instalado (ex.: JDK 17 ou JDK 21, conforme configurado no `pom.xml`). Para verificar se já está instalado, rode:

```bash
java -version
```

Caso não tenha o JDK instalado:

* **Windows:**
  ```cmd
  winget install Microsoft.OpenJDK.21
  ```
* **Linux (Debian / Ubuntu):**
  ```bash
  sudo apt update && sudo apt install -y openjdk-21-jdk
  ```
* **macOS (Homebrew):**
  ```bash
  brew install openjdk@21
  ```

*(Após instalar, abra um novo terminal para atualizar as variáveis de ambiente antes de rodar o Maven.)*

## Como rodar e testar

### 1. Back-end (Spring Boot + H2)

Na pasta raiz do projeto back-end (onde fica o `pom.xml`), rode um dos comandos abaixo para baixar as dependências e iniciar o servidor com o banco H2:

**Linux / macOS:**
```bash
./mvnw spring-boot:run
```

**Windows:**
```cmd
.\mvnw.cmd spring-boot:run
```

*(Caso não tenha o Maven Wrapper na pasta, utilize `mvn spring-boot:run`.)*

A API ficará disponível em `http://localhost:8080`.

### 2. Front-end

Abra o arquivo `index.html` no navegador ou utilize a extensão **Live Server** no VS Code para acessar as páginas (`Explorar Livros`, `Minha Estante`, `Cadastrar Livro` e `Login`).

Se quiser apenas testar a interface sem instalar o Java ou sem ligar o servidor no momento, abra a tela de login e clique na opção de **modo visitante**.

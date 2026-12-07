document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "http://localhost:8080/api/livros";
    const formCadastro = document.querySelector(".form-cadastro");

    if (!formCadastro) return;

    function garantirAviso() {
        let aviso = document.getElementById("avisoCadastroLivro");
        if (!aviso) {
            aviso = document.createElement("div");
            aviso.id = "avisoCadastroLivro";
            aviso.style.cssText =
                "display:none;margin-top:14px;padding:12px 14px;border-radius:10px;font-size:14px;font-weight:600;line-height:1.45;";
            formCadastro.appendChild(aviso);
        }
        return aviso;
    }

    function mostrarAviso(mensagem, sucesso = true) {
        const aviso = garantirAviso();
        if (sucesso) {
            aviso.style.backgroundColor = "#eef7f1";
            aviso.style.border = "1px solid #b7dec3";
            aviso.style.color = "#2f5d3e";
            aviso.innerHTML = `
                <div>${mensagem}</div>
                <div style="display:flex;gap:14px;margin-top:8px;flex-wrap:wrap;">
                    <a href="minhaEstante.html" style="color:#814b5b;text-decoration:underline;">Ir para Minha Estante</a>
                    <a href="explorarlivros.html" style="color:#814b5b;text-decoration:underline;">Ir para Explorar Livros</a>
                </div>
            `;
        } else {
            aviso.style.backgroundColor = "#fff5f5";
            aviso.style.border = "1px solid #f2b8b5";
            aviso.style.color = "#b3261e";
            aviso.textContent = mensagem;
        }
        aviso.style.display = "block";
    }

    function lerArquivoComoBase64(arquivo) {
        return new Promise((resolve, reject) => {
            const leitor = new FileReader();
            leitor.onload = () => resolve(leitor.result);
            leitor.onerror = () => reject(new Error("Falha ao ler a imagem"));
            leitor.readAsDataURL(arquivo);
        });
    }

    formCadastro.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const titulo = document.getElementById("titulo").value.trim();
        const autor = document.getElementById("autor").value.trim();
        const genero = document.getElementById("genero").value;
        const valorAno = document.getElementById("ano").value;
        const sinopse = document.getElementById("sinopse").value.trim();
        const inputCapa = document.getElementById("capa");

        if (!titulo || !autor) {
            mostrarAviso("Preencha título e autor para cadastrar o livro.", false);
            return;
        }

        const anoNumerico = valorAno
            ? parseInt(valorAno.substring(0, 4), 10)
            : 2026;

        let capaUrl = "../img/logo/icone.png";
        if (inputCapa && inputCapa.files && inputCapa.files[0]) {
            try {
                capaUrl = await lerArquivoComoBase64(inputCapa.files[0]);
            } catch (erro) {
                console.warn(
                    "Não foi possível ler a imagem, usando capa padrão:",
                    erro,
                );
            }
        }

        const novoLivro = {
            titulo,
            autor,
            genero: genero.toUpperCase(),
            status: "Não iniciado",
            sinopse: sinopse || "Sinopse cadastrada pela comunidade.",
            gancho: sinopse
                ? sinopse.slice(0, 90) + "..."
                : "Novo livro adicionado pela comunidade.",
            nota: 5.0,
            anoPublicacao: anoNumerico,
            capaUrl,
        };
        window.EntrelinhasEstanteUsuario?.salvarStatus(novoLivro, "Não iniciado");

        try {
            const resposta = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(novoLivro),
            });

            if (!resposta.ok) {
                mostrarAviso("Erro ao cadastrar livro. Verifique os campos.", false);
                return;
            }

            const livroSalvo = await resposta.json().catch(() => null);
            const criados = JSON.parse(
                localStorage.getItem("livrosCriadosIds") || "[]",
            ).map(String);

            if (livroSalvo && livroSalvo.id && !criados.includes(String(livroSalvo.id))) {
                criados.push(String(livroSalvo.id));
                localStorage.setItem("livrosCriadosIds", JSON.stringify(criados));
            }

            formCadastro.reset();
            mostrarAviso(
                `Livro "${novoLivro.titulo}" cadastrado com sucesso! Já disponível na Minha Estante e em Explorar Livros.`,
                true,
            );
        } catch (erro) {
            console.error("Erro ao conectar com o Spring Boot:", erro);
            mostrarAviso("Servidor offline. Inicie o back-end na porta 8080.", false);
        }
    });
});
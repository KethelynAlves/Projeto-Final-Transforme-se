document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "http://localhost:8080/api/livros";
    const gradeEstante = document.querySelector(".grade-livros-estante");
    const inputBusca = document.getElementById("leitura");
    const pills = document.querySelectorAll(".filter-pills .pill");

    // Elementos do Modal
    const modal = document.getElementById("bookModal");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const modalCoverImg = document.getElementById("modalCoverImg");
    const modalCategory = document.getElementById("modalCategory");
    const modalTitle = document.getElementById("modalTitle");
    const modalAuthor = document.getElementById("modalAuthor");
    const modalSynopsis = document.getElementById("modalSynopsis");

    let todosOsLivrosBanco = [];
    let filtroStatusAtual = "todos";

    // CARREGAR LIVROS DO SPRING BOOT (H2)
    async function carregarEstante() {
        if (!gradeEstante) return;

        try {
            const resposta = await fetch(API_URL);
            if (!resposta.ok) throw new Error("Falha ao conectar com a API");

            todosOsLivrosBanco = await resposta.json();
            aplicarFiltros();
        } catch (erro) {
            console.warn(
                "Back-end offline, ativando modo estático na estante:",
                erro,
            );
            configurarModoOffline();
        }
    }

    // Mapeia os status do banco para os botões da tela
    function mapearStatusParaFiltro(statusBanco) {
        if (!statusBanco) return "nao-iniciado";
        const s = String(statusBanco).toLowerCase().trim();

        if (s === "lido" || s === "completo") return "completo";
        if (s === "lendo" || s === "incompleto" || s === "quero ler")
            return "incompleto";
        if (
            s === "não iniciado" ||
            s === "nao iniciado" ||
            s === "nao-iniciado"
        )
            return "nao-iniciado";

        return "nao-iniciado";
    }

    function gerarEstrelas(nota) {
        const qtd = Math.round(nota || 5);
        return "★".repeat(qtd) + "☆".repeat(5 - qtd);
    }

    // RENDERIZAR OS CARDS DA ESTANTE
    function renderizarCards(lista) {
        gradeEstante.innerHTML = "";

        if (lista.length === 0) {
            gradeEstante.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px;">
                    <p style="margin-bottom: 12px; color: #555;">Nenhum livro encontrado nesta seção da sua estante.</p>
                    <a href="explorarlivros.html" class="btn-explorar">+ Adicionar livros do catálogo</a>
                </div>
            `;
            return;
        }

        lista.forEach((livro) => {
            const caminhoCapa =
                livro.capaUrl && livro.capaUrl.startsWith("../")
                    ? livro.capaUrl
                    : `../${livro.capaUrl || "img/logo/icone.png"}`;

            const statusSlug = mapearStatusParaFiltro(livro.status);
            const ehCompleto = statusSlug === "completo";

            const card = document.createElement("article");
            card.className = "card-livro";
            card.dataset.status = statusSlug;

            card.innerHTML = `
                <div class="capa-wrapper">
                    <span class="tag-categoria">${livro.genero}</span>
                    <img src="${caminhoCapa}" alt="${livro.titulo}" onerror="this.src='../img/logo/icone.png'" />
                    <div class="gancho-hover">
                        <p>"${livro.gancho || "Clique para ver detalhes"}"</p>
                        <span>Clique para ver detalhes</span>
                    </div>
                </div>
                <div class="info-livro">
                    <h3>${livro.titulo}</h3>
                    <p class="autor">${livro.autor}</p>
                    <div class="avaliacao">
                        <span class="estrelas">${gerarEstrelas(livro.nota)}</span>
                        <span class="nota">${livro.nota ? Number(livro.nota).toFixed(1) : "4.8"}</span>
                    </div>
                    <div style="display: flex; gap: 8px; margin-top: auto;">
                        <button type="button" class="btn-adicionar" style="flex: 1; ${ehCompleto ? "background-color: #4a7c59; color: #fff;" : ""}">
                            ${ehCompleto ? "✓ Completo" : "Continuar leitura"}
                        </button>
                        <button type="button" class="btn-remover-estante" title="Remover da estante"
                            style="padding: 8px 12px; border-radius: 10px; border: 1px solid #d9b8c4; background: #fff; color: #8D5367; cursor: pointer;">
                            <i class="bx bx-trash"></i>
                        </button>
                    </div>
                </div>
            `;

            // Abrir modal ao clicar no card
            card.addEventListener("click", (e) => {
                if (e.target.closest("button")) return;
                abrirModal({ ...livro, capaUrl: caminhoCapa });
            });

            // Botão "Continuar leitura" / "Completo" -> atualiza status no banco H2
            card.querySelector(".btn-adicionar").addEventListener(
                "click",
                async (e) => {
                    e.stopPropagation();
                    const novoStatus = ehCompleto ? "Incompleto" : "Completo";
                    await atualizarStatusNoBanco(livro, novoStatus);
                },
            );

            // Botão lixeira -> remove da estante (volta para 'Não iniciado')
            card.querySelector(".btn-remover-estante").addEventListener(
                "click",
                async (e) => {
                    e.stopPropagation();
                    await atualizarStatusNoBanco(livro, "Não iniciado");
                },
            );

            gradeEstante.appendChild(card);
        });
    }

    async function atualizarStatusNoBanco(livro, novoStatus) {
        try {
            const resp = await fetch(`${API_URL}/${livro.id}/status`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(novoStatus),
            });

            if (resp.ok) {
                livro.status = novoStatus;
                aplicarFiltros();
            }
        } catch (erro) {
            console.error("Erro ao atualizar status no banco:", erro);
        }
    }

    function renderizarLivrosCriados(livrosBanco) {
        const containerCriados = document.getElementById("gradeLivrosCriados");
        if (!containerCriados) return;

        const idsCriados = JSON.parse(
            localStorage.getItem("livrosCriadosIds") || "[]",
        ).map(String);
        const offlineCriados = JSON.parse(
            localStorage.getItem("livrosCriadosOffline") || "[]",
        );

        const daApi = livrosBanco.filter((l) =>
            idsCriados.includes(String(l.id)),
        );
        const combinados = [...daApi, ...offlineCriados];

        containerCriados.innerHTML = "";

        if (combinados.length === 0) {
            containerCriados.innerHTML =
                '<p style="color: #777; padding: 12px 0;">Você ainda não cadastrou livros.</p>';
            return;
        }

        combinados.forEach((livro) => {
            const caminhoCapa = !livro.capaUrl
                ? "../img/logo/icone.png"
                : livro.capaUrl.startsWith("data:") ||
                    livro.capaUrl.startsWith("http") ||
                    livro.capaUrl.startsWith("../")
                  ? livro.capaUrl
                  : `../${livro.capaUrl}`;

            const card = document.createElement("article");
            card.className = "card-livro";
            card.innerHTML = `
            <div class="capa-wrapper">
                <span class="tag-categoria">${livro.genero || "COMUNIDADE"}</span>
                <img src="${caminhoCapa}" alt="${livro.titulo}" onerror="this.src='../img/logo/icone.png'" />
            </div>
            <div class="info-livro">
                <h3>${livro.titulo}</h3>
                <p class="autor">${livro.autor}</p>
                <div class="avaliacao">
                    <span class="estrelas">★★★★★</span>
                    <span class="nota">${livro.nota ? Number(livro.nota).toFixed(1) : "5.0"}</span>
                </div>
            </div>
        `;

            card.addEventListener("click", () => {
                abrirModal({ ...livro, capaUrl: caminhoCapa });
            });

            containerCriados.appendChild(card);
        });
    }

    // FILTROS
    function aplicarFiltros() {
        const termo = (inputBusca?.value || "").toLowerCase().trim();

        if (todosOsLivrosBanco.length > 0) {
            const filtrados = todosOsLivrosBanco.filter((livro) => {
                const slug = mapearStatusParaFiltro(livro.status);
                const bateTexto =
                    livro.titulo.toLowerCase().includes(termo) ||
                    livro.autor.toLowerCase().includes(termo) ||
                    (livro.genero &&
                        livro.genero.toLowerCase().includes(termo));

                if (!bateTexto) return false;

                if (filtroStatusAtual === "todos") {
                    return slug === "completo" || slug === "incompleto";
                }

                if (filtroStatusAtual === "nao-iniciado") {
                    return slug === "nao-iniciado";
                }

                return slug === filtroStatusAtual;
            });

            renderizarCards(filtrados);
        } else {
            // Modo offline (cards estáticos do HTML)
            document
                .querySelectorAll(".grade-livros-estante .card-livro")
                .forEach((card) => {
                    const titulo = card
                        .querySelector("h3")
                        .innerText.toLowerCase();
                    const autor = card
                        .querySelector(".autor")
                        .innerText.toLowerCase();
                    const statusCard = (card.dataset.status || "nao-iniciado")
                        .toLowerCase()
                        .trim();

                    const bateTexto =
                        titulo.includes(termo) || autor.includes(termo);
                    let bateStatus = false;

                    if (filtroStatusAtual === "todos") {
                        bateStatus =
                            statusCard === "completo" ||
                            statusCard === "incompleto";
                    } else {
                        bateStatus = statusCard === filtroStatusAtual;
                    }

                    card.style.display =
                        bateTexto && bateStatus ? "flex" : "none";
                });
        }
    }

    pills.forEach((pill) => {
        pill.addEventListener("click", () => {
            pills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");

            const texto = pill.innerText.toLowerCase().trim();
            if (texto === "todos") filtroStatusAtual = "todos";
            else if (texto === "completo") filtroStatusAtual = "completo";
            else if (texto === "incompleto") filtroStatusAtual = "incompleto";
            else filtroStatusAtual = "nao-iniciado";

            aplicarFiltros();
        });
    });

    if (inputBusca) inputBusca.addEventListener("input", aplicarFiltros);

    // MODAL DE DETALHES
    function abrirModal(livro) {
        if (!modal) return;
        modalCoverImg.src = livro.capaUrl;
        modalCategory.textContent = livro.genero;
        modalTitle.textContent = livro.anoPublicacao
            ? `${livro.titulo} (${livro.anoPublicacao})`
            : livro.titulo;
        modalAuthor.textContent = livro.autor;
        modalSynopsis.textContent = livro.sinopse || "Sinopse indisponível.";

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
    }

    function fecharModal() {
        if (!modal) return;
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
    }

    if (closeModalBtn) closeModalBtn.addEventListener("click", fecharModal);
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) fecharModal();
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal && modal.classList.contains("open"))
            fecharModal();
    });

    // FALLBACK OFFLINE (GITHUB PAGES)
    function configurarModoOffline() {
        document
            .querySelectorAll(".grade-livros-estante .card-livro")
            .forEach((card) => {
                card.addEventListener("click", (e) => {
                    if (e.target.closest("button")) return;
                    abrirModal({
                        titulo: card.querySelector("h3").textContent.trim(),
                        autor: card.querySelector(".autor").textContent.trim(),
                        genero: card
                            .querySelector(".tag-categoria")
                            .textContent.trim(),
                        capaUrl: card
                            .querySelector(".capa-wrapper img")
                            .getAttribute("src"),
                        sinopse: "Livro salvo na sua estante pessoal.",
                    });
                });
            });
    }

    carregarEstante();
});

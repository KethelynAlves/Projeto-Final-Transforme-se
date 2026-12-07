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
    let apiOnline = false;

    function normalizarTexto(valor) {
        return String(valor || "")
            .toLowerCase()
            .trim();
    }

    function estaNaEstante(livro) {
        const s = normalizarTexto(livro && livro.status);
        if (
            !s ||
            s === "fora da estante" ||
            s === "removido" ||
            s === "nenhum"
        ) {
            return false;
        }
        return [
            "não iniciado",
            "nao iniciado",
            "nao-iniciado",
            "incompleto",
            "leitura iniciada",
            "lendo",
            "quero ler",
            "completo",
            "concluído",
            "concluido",
            "leitura concluída",
            "leitura concluida",
            "lido",
        ].includes(s);
    }

    function mapearStatusParaFiltro(statusBanco) {
        const s = normalizarTexto(statusBanco);
        if (
            !s ||
            s === "fora da estante" ||
            s === "fora-da-estante" ||
            s === "removido" ||
            s === "nenhum"
        ) {
            return "fora-da-estante";
        }
        if (
            s === "completo" ||
            s === "concluído" ||
            s === "concluido" ||
            s === "leitura concluída" ||
            s === "leitura concluida" ||
            s === "lido"
        ) {
            return "completo";
        }
        if (
            s === "incompleto" ||
            s === "leitura iniciada" ||
            s === "lendo" ||
            s === "quero ler"
        ) {
            return "incompleto";
        }
        return "nao-iniciado";
    }

    function obterRotuloBotaoStatus(statusBanco) {
        const slug = mapearStatusParaFiltro(statusBanco);
        if (slug === "fora-da-estante") return "Adicionar à estante";
        if (slug === "completo") return "Concluído";
        if (slug === "incompleto") return "Leitura iniciada";
        return "Não iniciado";
    }

    function obterProximoStatus(statusBanco) {
        const slug = mapearStatusParaFiltro(statusBanco);
        if (slug === "fora-da-estante") return "Não iniciado";
        if (slug === "nao-iniciado") return "Leitura iniciada";
        if (slug === "incompleto") return "Concluído";
        return "Não iniciado";
    }

    async function carregarEstante() {
        if (!gradeEstante) return;

        try {
            const resposta = await fetch(API_URL);
            if (!resposta.ok) throw new Error("Falha ao conectar com a API");

            todosOsLivrosBanco = await resposta.json();
            window.EntrelinhasCatalogoOffline?.registrarLivros(
                todosOsLivrosBanco,
            );
            if (window.EntrelinhasEstanteUsuario) {
                todosOsLivrosBanco =
                    window.EntrelinhasEstanteUsuario.aplicarEmLista(
                        todosOsLivrosBanco,
                    );
            }
            aplicarFiltros();
            renderizarLivrosCriados(todosOsLivrosBanco);
            apiOnline = true;
        } catch (erro) {
            console.warn(
                "Back-end offline, ativando modo estático na estante:",
                erro,
            );
            configurarModoOffline();
            renderizarLivrosCriados(todosOsLivrosBanco);
            apiOnline = false;
        }
    }

    function gerarEstrelas(nota) {
        const qtd = Math.round(nota || 5);
        return "★".repeat(qtd) + "☆".repeat(5 - qtd);
    }

    function aplicarEstiloBotaoStatus(btn, slug) {
        btn.style.backgroundColor = "";
        btn.style.color = "";
        btn.style.borderColor = "";

        if (slug === "completo") {
            btn.style.backgroundColor = "#4a7c59";
            btn.style.color = "#ffffff";
            btn.style.borderColor = "#4a7c59";
        } else if (slug === "incompleto") {
            btn.style.backgroundColor = "#8d5367";
            btn.style.color = "#ffffff";
            btn.style.borderColor = "#8d5367";
        }
    }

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

        lista.forEach((livro, indice) => {
            const caminhoCapa =
                livro.capaUrl &&
                (livro.capaUrl.startsWith("../") ||
                    livro.capaUrl.startsWith("data:") ||
                    livro.capaUrl.startsWith("http"))
                    ? livro.capaUrl
                    : `../${livro.capaUrl || "img/logo/icone.png"}`;

            const statusSlug = mapearStatusParaFiltro(livro.status);
            const rotuloBotao = obterRotuloBotaoStatus(livro.status);

            const card = document.createElement("article");
            card.className = "card-livro";
            card.dataset.status = statusSlug;

            card.innerHTML = `
                <div class="capa-wrapper">
                    <span class="tag-categoria">${livro.genero}</span>
                    <img src="${caminhoCapa}" alt="${livro.titulo}" onerror="this.src='../img/logo/icone.png'" />
                    <div class="gancho-hover">
                        <p>"${livro.gancho || "Veja mais"}"</p>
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
                        <button type="button" class="btn-adicionar" style="flex: 1;">
                            ${rotuloBotao}
                        </button>
                        <button type="button" class="btn-remover-estante" title="Remover da estante"
                            style="padding: 8px 12px; border-radius: 10px; border: 1px solid #d9b8c4; background: #fff; color: #8D5367; cursor: pointer;">
                            <i class="bx bx-trash"></i>
                        </button>
                    </div>
                </div>
            `;

            const btnStatus = card.querySelector(".btn-adicionar");
            aplicarEstiloBotaoStatus(btnStatus, statusSlug);

            card.addEventListener("click", (e) => {
                if (e.target.closest("button")) return;
                abrirModal({ ...livro, capaUrl: caminhoCapa }, indice);
            });

            btnStatus.addEventListener("click", (e) => {
                e.stopPropagation();
                const proximoStatus = obterProximoStatus(livro.status);
                atualizarStatusDoLivro(livro, proximoStatus);
            });

            card.querySelector(".btn-remover-estante").addEventListener(
                "click",
                (e) => {
                    e.stopPropagation();
                    atualizarStatusDoLivro(livro, "Fora da estante");
                },
            );

            gradeEstante.appendChild(card);
        });
    }

    async function atualizarStatusDoLivro(livro, novoStatus) {
        window.EntrelinhasEstanteUsuario?.salvarStatus(livro, novoStatus);
        livro.status = novoStatus;
        aplicarFiltros();
        if (!livro.id) return;
        try {
            await fetch(`${API_URL}/${livro.id}/status`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(novoStatus),
            });
        } catch (_) {}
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

        combinados.forEach((livro, indice) => {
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
                abrirModal({ ...livro, capaUrl: caminhoCapa }, indice);
            });

            containerCriados.appendChild(card);
        });
    }

    function aplicarFiltros() {
        const termo = normalizarTexto(inputBusca?.value);

        if (todosOsLivrosBanco.length > 0) {
            const filtrados = todosOsLivrosBanco.filter((livro) => {
                if (!estaNaEstante(livro)) return false;

                const slug = mapearStatusParaFiltro(livro.status);
                const bateTexto =
                    normalizarTexto(livro.titulo).includes(termo) ||
                    normalizarTexto(livro.autor).includes(termo) ||
                    normalizarTexto(livro.genero).includes(termo);

                if (!bateTexto) return false;

                if (filtroStatusAtual === "todos") return true;
                return slug === filtroStatusAtual;
            });

            renderizarCards(filtrados);
        } else {
            let encontrouLivro = false;
            document
                .querySelectorAll(".grade-livros-estante .card-livro")
                .forEach((card) => {
                    const titulo = normalizarTexto(
                        card.querySelector("h3")?.textContent,
                    );
                    const autor = normalizarTexto(
                        card.querySelector(".autor")?.textContent,
                    );
                    const statusRaw = card.dataset.status || "";
                    const salvoCard = estaNaEstante({ status: statusRaw });
                    const slugCard = mapearStatusParaFiltro(statusRaw);

                    const bateTexto =
                        titulo.includes(termo) || autor.includes(termo);
                    let bateStatus = false;

                    if (!salvoCard) {
                        bateStatus = false;
                    } else if (filtroStatusAtual === "todos") {
                        bateStatus = true;
                    } else {
                        bateStatus = slugCard === filtroStatusAtual;
                    }

                    card.style.display =
                        bateTexto && bateStatus ? "flex" : "none";
                    if (bateTexto && bateStatus) encontrouLivro = true;
                });

            let avisoVazio = gradeEstante?.querySelector(
                ".estante-vazia-offline",
            );
            if (!encontrouLivro && gradeEstante && !avisoVazio) {
                avisoVazio = document.createElement("p");
                avisoVazio.className = "estante-vazia-offline";
                avisoVazio.style.cssText =
                    "grid-column:1/-1;text-align:center;padding:24px;color:#555;";
                avisoVazio.innerHTML =
                    'Nenhum livro encontrado nesta seção. <a href="explorarlivros.html">Explore os livros para adicionar.</a>';
                gradeEstante.appendChild(avisoVazio);
            } else if (encontrouLivro && avisoVazio) {
                avisoVazio.remove();
            }
        }
    }

    pills.forEach((pill) => {
        pill.addEventListener("click", () => {
            pills.forEach((p) => p.classList.remove("active"));
            pill.classList.add("active");

            const texto = normalizarTexto(pill.innerText);
            if (texto === "todos") filtroStatusAtual = "todos";
            else if (texto === "completo" || texto === "concluído")
                filtroStatusAtual = "completo";
            else if (
                texto === "incompleto" ||
                texto === "leitura iniciada" ||
                texto === "lendo"
            ) {
                filtroStatusAtual = "incompleto";
            } else {
                filtroStatusAtual = "nao-iniciado";
            }

            aplicarFiltros();
        });
    });

    if (inputBusca) inputBusca.addEventListener("input", aplicarFiltros);

    function abrirModal(livro, indiceLivro = 0) {
        if (!modal) return;
        modalCoverImg.src = livro.capaUrl;
        modalCategory.textContent = livro.genero;
        modalTitle.textContent = livro.anoPublicacao
            ? `${livro.titulo} (${livro.anoPublicacao})`
            : livro.titulo;
        modalAuthor.textContent = livro.autor;
        const modalTagsEl = document.getElementById("modalTags");
        if (modalTagsEl) {
            modalTagsEl.style.display = livro.genero ? "flex" : "none";
            modalTagsEl.innerHTML = livro.genero
                ? `<span class="tag-pill">${livro.genero}</span>`
                : "";
        }
        modalSynopsis.textContent = livro.sinopse || "Sinopse indisponível.";

        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        window.EntrelinhasAvaliacoes?.montarNoModal({
            modal,
            livro,
            indiceLivro,
            modoOnline: apiOnline,
        });
    }

    function fecharModal() {
        if (!modal) return;
        if (modal.contains(document.activeElement)) {
            document.activeElement.blur();
        }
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

    function configurarModoOffline() {
        document
            .querySelectorAll(".grade-livros-estante .card-livro")
            .forEach((card, indice) => {
                const btnStatus = card.querySelector(".btn-adicionar");
                const containerBotoes = btnStatus
                    ? btnStatus.parentElement
                    : null;
                let btnLixeira = card.querySelector(".btn-remover-estante");
                if (!btnLixeira && containerBotoes) {
                    containerBotoes.style.display = "flex";
                    containerBotoes.style.gap = "8px";
                    containerBotoes.style.marginTop = "auto";
                    if (btnStatus) btnStatus.style.flex = "1";

                    btnLixeira = document.createElement("button");
                    btnLixeira.type = "button";
                    btnLixeira.className = "btn-remover-estante";
                    btnLixeira.title = "Remover da estante";
                    btnLixeira.style.cssText =
                        "padding: 8px 12px; border-radius: 10px; border: 1px solid #d9b8c4; background: #fff; color: #8D5367; cursor: pointer;";
                    btnLixeira.innerHTML = "<i class='bx bx-trash'></i>";
                    containerBotoes.appendChild(btnLixeira);
                }

                if (btnLixeira) {
                    btnLixeira.addEventListener("click", (e) => {
                        e.stopPropagation();
                        window.EntrelinhasEstanteUsuario?.salvarStatus(
                            { titulo: tituloCard },
                            "Fora da estante",
                        );
                        card.dataset.status = "fora-da-estante";
                        aplicarFiltros();
                    });
                }
                const tituloCard =
                    card.querySelector("h3")?.textContent?.trim() || "";
                const statusSalvo =
                    window.EntrelinhasEstanteUsuario?.obterStatus({
                        titulo: tituloCard,
                    });
                const statusInicial =
                    statusSalvo || card.dataset.status || "Fora da estante";
                const statusSlug = mapearStatusParaFiltro(statusInicial);
                card.dataset.status = statusSlug;

                if (btnStatus) {
                    btnStatus.textContent =
                        obterRotuloBotaoStatus(statusInicial);
                    aplicarEstiloBotaoStatus(btnStatus, statusSlug);

                    btnStatus.addEventListener("click", (e) => {
                        e.stopPropagation();
                        const proximo = obterProximoStatus(
                            card.dataset.status || "nao-iniciado",
                        );
                        const novoSlug = mapearStatusParaFiltro(proximo);
                        window.EntrelinhasEstanteUsuario?.salvarStatus(
                            { titulo: tituloCard },
                            proximo,
                        );
                        card.dataset.status = novoSlug;
                        btnStatus.textContent = obterRotuloBotaoStatus(proximo);
                        aplicarEstiloBotaoStatus(btnStatus, novoSlug);
                        aplicarFiltros();
                    });
                }

                const cardsEstaticos = Array.from(
                    document.querySelectorAll(
                        ".grade-livros-estante .card-livro",
                    ),
                ).map((card) => ({
                    id: null,
                    titulo: card.querySelector("h3")?.textContent?.trim() || "",
                    autor:
                        card.querySelector(".autor")?.textContent?.trim() || "",
                    genero:
                        card
                            .querySelector(".tag-categoria")
                            ?.textContent?.trim() || "GERAL",
                    capaUrl:
                        card
                            .querySelector(".capa-wrapper img")
                            ?.getAttribute("src") || "../img/logo/icone.png",
                    sinopse: "Livro salvo na sua estante pessoal.",
                    status: "Fora da estante",
                }));

                window.EntrelinhasCatalogoOffline?.registrarLivros(
                    cardsEstaticos,
                );
                const catalogoCompleto =
                    window.EntrelinhasCatalogoOffline?.obterTodos() ||
                    cardsEstaticos;

                todosOsLivrosBanco = window.EntrelinhasEstanteUsuario
                    ? window.EntrelinhasEstanteUsuario.aplicarEmLista(
                          catalogoCompleto,
                      )
                    : catalogoCompleto;

                aplicarFiltros();

                card.addEventListener("click", (e) => {
                    if (e.target.closest("button")) return;
                    abrirModal(
                        {
                            titulo: card.querySelector("h3").textContent.trim(),
                            autor: card
                                .querySelector(".autor")
                                .textContent.trim(),
                            genero: card
                                .querySelector(".tag-categoria")
                                .textContent.trim(),
                            capaUrl: card
                                .querySelector(".capa-wrapper img")
                                .getAttribute("src"),
                            sinopse: "Livro salvo na sua estante pessoal.",
                        },
                        indice,
                    );
                });
            });

        aplicarFiltros();
    }

    carregarEstante();
});

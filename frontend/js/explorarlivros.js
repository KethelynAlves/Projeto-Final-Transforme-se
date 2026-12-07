document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "http://localhost:8080/api/livros";
    const gradeLivros = document.querySelector(".grade-livros");
    const tituloContador = document.querySelector(".topo-lista h2");
    const inputBusca = document.getElementById("busca");
    const selectCategoria = document.getElementById("categoria");
    const btnSurpreenda = document.getElementById("btn-surpreenda");

    // Filtros mobile
    const btnAbrirFiltros = document.getElementById("btnAbrirFiltros");
    const btnFecharFiltros = document.getElementById("btnFecharFiltros");
    const barraFiltros = document.getElementById("barraFiltros");

    // Elementos do Modal
    const modal = document.getElementById("bookModal");
    const closeModalBtn = document.getElementById("closeModalBtn");
    const modalCoverImg = document.getElementById("modalCoverImg");
    const modalCategory = document.getElementById("modalCategory");
    const modalTitle = document.getElementById("modalTitle");
    const modalAuthor = document.getElementById("modalAuthor");
    const modalSynopsis = document.getElementById("modalSynopsis");
    const btnSalvarModal = modal?.querySelector(".btn-save");

    let todosOsLivros = [];
    let livroAtualModal = null;
    let apiOnline = false;

    if (btnAbrirFiltros && barraFiltros) {
        btnAbrirFiltros.addEventListener("click", () => {
            const aberto = barraFiltros.classList.toggle("aberto");
            btnAbrirFiltros.setAttribute("aria-expanded", aberto);
        });
    }

    if (btnFecharFiltros && barraFiltros) {
        btnFecharFiltros.addEventListener("click", () => {
            barraFiltros.classList.remove("aberto");
            btnAbrirFiltros.setAttribute("aria-expanded", "false");
        });
    }

    async function carregarLivros() {
        try {
            const resposta = await fetch(API_URL);
            if (!resposta.ok) throw new Error("Erro ao buscar livros da API");

            todosOsLivros = await resposta.json();
            window.EntrelinhasCatalogoOffline?.registrarLivros(todosOsLivros);
            if (window.EntrelinhasEstanteUsuario) {
                todosOsLivros =
                    window.EntrelinhasEstanteUsuario.aplicarEmLista(
                        todosOsLivros,
                    );
            }
            renderizarLivros(todosOsLivros);
            apiOnline = true;
        } catch (erro) {
            console.warn(
                "Back-end offline (GitHub Pages/estático), ativando modo offline:",
                erro,
            );
            ativarModoOffline();
            apiOnline = false;
        }
    }

    function estaNaEstante(livro) {
        if (!livro || !livro.status) return false;
        const s = String(livro.status).trim().toLowerCase();
        return [
            "não iniciado",
            "nao iniciado",
            "incompleto",
            "leitura iniciada",
            "lendo",
            "quero ler",
            "completo",
            "concluído",
            "concluido",
            "lido",
        ].includes(s);
    }

    function sincronizarBotoesEstante(livro) {
        if (!livro) return;
        const naEstante = estaNaEstante(livro);

        const botaoCard = livro.id
            ? document.querySelector(`.btn-adicionar[data-id="${livro.id}"]`)
            : livro._botaoCardRef;

        if (botaoCard) {
            botaoCard.innerText = naEstante
                ? "✓ Na Estante"
                : "+ Minha Estante";
            botaoCard.style.backgroundColor = naEstante ? "#8D5367" : "#FFF9F7";
            botaoCard.style.color = naEstante ? "#FFF9F7" : "#8D5367";
        }

        if (btnSalvarModal && livroAtualModal === livro) {
            btnSalvarModal.innerHTML = naEstante
                ? '<i class="bx bx-check"></i> Salvo na estante'
                : '<i class="bx bx-heart"></i> Salvar na estante';
        }
    }

    function alternarEstante(livro) {
        if (!livro) return;

        const jaSalvo = estaNaEstante(livro);
        const novoStatus = jaSalvo ? "Fora da estante" : "Não iniciado";
        livro.status = novoStatus;

        const itemLista = todosOsLivros.find(
            (item) =>
                (livro.id && String(item.id) === String(livro.id)) ||
                String(item.titulo || "")
                    .toLowerCase()
                    .trim() ===
                    String(livro.titulo || "")
                        .toLowerCase()
                        .trim(),
        );
        if (itemLista) itemLista.status = novoStatus;

        window.EntrelinhasEstanteUsuario?.salvarStatus(livro, novoStatus);
        sincronizarBotoesEstante(livro);
    }

    if (btnSalvarModal) {
        btnSalvarModal.addEventListener("click", () => {
            alternarEstante(livroAtualModal);
        });
    }

    function gerarEstrelas(nota) {
        const arredondada = Math.round(nota || 5);
        return "★".repeat(arredondada) + "☆".repeat(5 - arredondada);
    }

    function renderizarLivros(lista) {
        if (!gradeLivros) return;
        gradeLivros.innerHTML = "";

        if (tituloContador) {
            tituloContador.textContent = `Todos os livros (${lista.length})`;
        }

        if (lista.length === 0) {
            gradeLivros.innerHTML =
                '<p style="grid-column: 1/-1; text-align: center; padding: 40px;">Nenhum livro encontrado com esses filtros.</p>';
            return;
        }

        lista.forEach((livro, indice) => {
            const card = document.createElement("article");
            card.className = "card-livro";

            const caminhoCapa = !livro.capaUrl
                ? "../img/logo/icone.png"
                : livro.capaUrl.startsWith("data:") ||
                    livro.capaUrl.startsWith("http") ||
                    livro.capaUrl.startsWith("../")
                  ? livro.capaUrl
                  : `../${livro.capaUrl}`;

            const jaNaEstante = estaNaEstante(livro);

            card.innerHTML = `
                <div class="capa-wrapper">
                    <span class="tag-categoria">${livro.genero}</span>
                    <img src="${caminhoCapa}" alt="${livro.titulo}" onerror="this.src='../img/logo/icone.png'" />
                    <div class="gancho-hover">
                        <p>"${livro.gancho || (livro.sinopse ? livro.sinopse.slice(0, 90) + "..." : "Clique para ver detalhes")}"</p>
                        <span>Clique para ler mais</span>
                    </div>
                </div>
                <div class="info-livro">
                    <h3>${livro.titulo}</h3>
                    <p class="autor">${livro.autor}</p>
                    <div class="avaliacao">
                        <span class="estrelas">${gerarEstrelas(livro.nota)}</span>
                        <span class="nota">${livro.nota ? Number(livro.nota).toFixed(1) : "5.0"}</span>
                    </div>
                    <button type="button" class="btn-adicionar" data-id="${livro.id}"
                        style="${jaNaEstante ? "background-color: #8D5367; color: #FFF9F7;" : ""}">
                        ${jaNaEstante ? "✓ Na Estante" : "+ Minha Estante"}
                    </button>
                </div>
            `;

            const livroComCapa = { ...livro, capaUrl: caminhoCapa };

            card.addEventListener("click", (event) => {
                if (event.target.closest(".btn-adicionar")) return;
                abrirModal(livroComCapa, indice);
            });

            card.querySelector(".btn-adicionar").addEventListener(
                "click",
                (e) => {
                    e.stopPropagation();
                    alternarEstante(livroComCapa);
                    livro.status = livroComCapa.status;
                },
            );

            gradeLivros.appendChild(card);
        });
    }

    function verificarCategoria(etiqueta, categoriaEscolhida) {
        if (!categoriaEscolhida) return true;
        const gen = etiqueta.toLowerCase();

        if (categoriaEscolhida === "romance") return gen.includes("romance");
        if (categoriaEscolhida === "ficcao")
            return (
                gen.includes("ficção") ||
                gen.includes("fantasia") ||
                gen.includes("distopia")
            );
        if (categoriaEscolhida === "suspense")
            return (
                gen.includes("suspense") ||
                gen.includes("mistério") ||
                gen.includes("investigação")
            );
        if (categoriaEscolhida === "nao-ficcao")
            return (
                gen.includes("ensaio") ||
                gen.includes("crítica") ||
                gen.includes("religioso") ||
                gen.includes("diário") ||
                gen.includes("criatividade")
            );
        if (categoriaEscolhida === "classicos")
            return (
                gen.includes("literatura") ||
                gen.includes("fábula") ||
                gen.includes("clássico")
            );

        return false;
    }

    function filtrarLivros() {
        const termo = (inputBusca?.value || "").toLowerCase().trim();
        const cat = selectCategoria?.value || "";

        if (todosOsLivros.length > 0) {
            const filtrados = todosOsLivros.filter((livro) => {
                const bateTexto =
                    livro.titulo.toLowerCase().includes(termo) ||
                    livro.autor.toLowerCase().includes(termo) ||
                    (livro.sinopse &&
                        livro.sinopse.toLowerCase().includes(termo));

                return bateTexto && verificarCategoria(livro.genero, cat);
            });
            renderizarLivros(filtrados);
            return;
        }

        const cardsEstaticos = document.querySelectorAll(".card-livro");
        let visiveis = 0;
        cardsEstaticos.forEach((card) => {
            const titulo = card.querySelector("h3").innerText.toLowerCase();
            const autor = card.querySelector(".autor").innerText.toLowerCase();
            const etiqueta = card.querySelector(".tag-categoria").innerText;

            if (
                (titulo.includes(termo) || autor.includes(termo)) &&
                verificarCategoria(etiqueta, cat)
            ) {
                card.style.display = "flex";
                visiveis++;
            } else {
                card.style.display = "none";
            }
        });
        if (tituloContador)
            tituloContador.innerText = `Todos os livros (${visiveis})`;
    }

    if (inputBusca) inputBusca.addEventListener("input", filtrarLivros);
    if (selectCategoria)
        selectCategoria.addEventListener("change", filtrarLivros);

    function tocarSomRoleta(tipo) {
        const audioCtx = new (
            window.AudioContext || window.webkitAudioContext
        )();
        const oscilador = audioCtx.createOscillator();
        const volume = audioCtx.createGain();

        oscilador.connect(volume);
        volume.connect(audioCtx.destination);

        if (tipo === "passo") {
            oscilador.type = "triangle";
            oscilador.frequency.setValueAtTime(500, audioCtx.currentTime);
            volume.gain.setValueAtTime(0.08, audioCtx.currentTime);
            volume.gain.exponentialRampToValueAtTime(
                0.001,
                audioCtx.currentTime + 0.06,
            );
            oscilador.start();
            oscilador.stop(audioCtx.currentTime + 0.06);
        } else {
            oscilador.type = "sine";
            oscilador.frequency.setValueAtTime(523, audioCtx.currentTime);
            oscilador.frequency.setValueAtTime(659, audioCtx.currentTime + 0.1);
            oscilador.frequency.setValueAtTime(784, audioCtx.currentTime + 0.2);
            volume.gain.setValueAtTime(0.12, audioCtx.currentTime);
            volume.gain.exponentialRampToValueAtTime(
                0.001,
                audioCtx.currentTime + 0.4,
            );
            oscilador.start();
            oscilador.stop(audioCtx.currentTime + 0.4);
        }
    }

    if (btnSurpreenda) {
        btnSurpreenda.addEventListener("click", () => {
            if (inputBusca) inputBusca.value = "";
            if (selectCategoria) selectCategoria.value = "";
            filtrarLivros();

            const cardsAtuais = document.querySelectorAll(".card-livro");
            if (cardsAtuais.length === 0) return;

            cardsAtuais.forEach((card) =>
                card.classList.remove("card-sorteado", "card-passando"),
            );

            btnSurpreenda.disabled = true;
            btnSurpreenda.innerText = "🎲 Sorteando...";

            let passos = 0;
            const totalPassos = 14;
            let indiceAtual = 0;

            const intervalo = setInterval(() => {
                cardsAtuais.forEach((card) =>
                    card.classList.remove("card-passando"),
                );

                indiceAtual = Math.floor(Math.random() * cardsAtuais.length);
                cardsAtuais[indiceAtual].classList.add("card-passando");
                tocarSomRoleta("passo");

                passos++;

                if (passos >= totalPassos) {
                    clearInterval(intervalo);
                    cardsAtuais[indiceAtual].classList.remove("card-passando");

                    const livroEscolhido = cardsAtuais[indiceAtual];
                    livroEscolhido.classList.add("card-sorteado");
                    livroEscolhido.scrollIntoView({
                        behavior: "smooth",
                        block: "center",
                    });
                    tocarSomRoleta("vitoria");

                    btnSurpreenda.disabled = false;
                    btnSurpreenda.innerText = "🎲 Me Surpreenda";

                    setTimeout(
                        () => livroEscolhido.classList.remove("card-sorteado"),
                        4000,
                    );
                }
            }, 110);
        });
    }

    function abrirModal(livro, indiceLivro = 0) {
        if (!modal) return;
        livroAtualModal = livro;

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
        modalSynopsis.textContent = livro.sinopse;

        sincronizarBotoesEstante(livro);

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

    function ativarModoOffline() {
        const livrosCapturados = [];

        document.querySelectorAll(".card-livro").forEach((card, indice) => {
            const btn = card.querySelector(".btn-adicionar");
            const baseLivro = {
                id: null,
                titulo: card.querySelector("h3").textContent.trim(),
                autor: card.querySelector(".autor").textContent.trim(),
                genero: card.querySelector(".tag-categoria").textContent.trim(),
                capaUrl: card
                    .querySelector(".capa-wrapper img")
                    .getAttribute("src"),
                sinopse:
                    card.querySelector(".gancho-hover p")?.textContent.trim() ||
                    "Sinopse do livro.",
                status: "Fora da estante",
                _botaoCardRef: btn,
            };
            livrosCapturados.push(baseLivro);

            const objOffline = window.EntrelinhasEstanteUsuario
                ? {
                      ...baseLivro,
                      status: window.EntrelinhasEstanteUsuario.obterStatus(
                          baseLivro,
                      ),
                  }
                : baseLivro;

            sincronizarBotoesEstante(objOffline);

            if (btn) {
                btn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    alternarEstante(objOffline);
                });
            }

            card.addEventListener("click", (event) => {
                if (event.target.closest(".btn-adicionar")) return;
                abrirModal(objOffline, indice);
            });
        });

        window.EntrelinhasCatalogoOffline?.registrarLivros(livrosCapturados);

        const criadosOffline = JSON.parse(
            localStorage.getItem("livrosCriadosOffline") || "[]",
        );
        if (criadosOffline.length > 0 && gradeLivros) {
            const listaComStatus = window.EntrelinhasEstanteUsuario
                ? window.EntrelinhasEstanteUsuario.aplicarEmLista([
                      ...livrosCapturados,
                      ...criadosOffline,
                  ])
                : [...livrosCapturados, ...criadosOffline];
            todosOsLivros = listaComStatus;
            renderizarLivros(todosOsLivros);
        }
    }

    carregarLivros();
});

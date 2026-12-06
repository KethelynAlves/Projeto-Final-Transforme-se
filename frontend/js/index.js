document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "http://localhost:8080/api/livros";
    const cards = document.querySelectorAll(".grade-home-cards .card-livro");
    if (!cards.length) return;

    let livrosApi = [];

    function normalizar(texto) {
        return String(texto || "")
            .toLowerCase()
            .trim();
    }

    function estaSalvo(status) {
        const s = normalizar(status);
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

    function aplicarVisualBotao(btn, salvo) {
        if (!btn) return;
        if (salvo) {
            btn.textContent = "✓ Na estante";
            btn.classList.add("salvo");
            btn.style.backgroundColor = "#4a7c59";
            btn.style.color = "#ffffff";
        } else {
            btn.textContent = "+ Adicionar à Estante";
            btn.classList.remove("salvo");
            btn.style.backgroundColor = "";
            btn.style.color = "";
        }
    }

    function encontrarLivroNoBanco(tituloCard) {
        const alvo = normalizar(tituloCard);
        return livrosApi.find((l) => normalizar(l.titulo) === alvo) || null;
    }

    function obterStatusDaEstante(livro) {
        return (
            window.EntrelinhasEstanteUsuario?.obterStatus(livro) ||
            "Fora da estante"
        );
    }

    async function sincronizarEstadoInicial() {
        try {
            const resp = await fetch(API_URL);
            if (!resp.ok) throw new Error("Falha ao buscar livros");
            livrosApi = await resp.json();
        } catch (erro) {
            console.warn(
                "Back-end offline no index; usando estado local:",
                erro,
            );
        }

        cards.forEach((card) => {
            const titulo = card.querySelector("h3")?.textContent?.trim() || "";
            const btn = card.querySelector(".btn-adicionar");
            const livroBanco = encontrarLivroNoBanco(titulo);
            const salvo = estaSalvo(
                obterStatusDaEstante(livroBanco || { titulo }),
            );

            card.dataset.salvo = salvo ? "true" : "false";
            aplicarVisualBotao(btn, salvo);
        });
    }

    cards.forEach((card) => {
        const titulo = card.querySelector("h3")?.textContent?.trim() || "";
        const btn = card.querySelector(".btn-adicionar");
        if (!btn) return;

        btn.type = "button";
        btn.addEventListener("click", async (e) => {
            e.stopPropagation();

            const jaSalvo = card.dataset.salvo === "true";
            const proximoSalvo = !jaSalvo;
            const novoStatus = proximoSalvo
                ? "Não iniciado"
                : "Fora da estante";

            card.dataset.salvo = proximoSalvo ? "true" : "false";
            aplicarVisualBotao(btn, proximoSalvo);

            const livroBanco = encontrarLivroNoBanco(titulo);
            window.EntrelinhasEstanteUsuario?.salvarStatus(
                livroBanco || { titulo },
                novoStatus,
            );
            if (livroBanco) livroBanco.status = novoStatus;
        });
    });

    sincronizarEstadoInicial();
});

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

        const estanteLocal = JSON.parse(
            localStorage.getItem("estanteOfflineIds") || "[]",
        ).map(String);

        cards.forEach((card) => {
            const titulo = card.querySelector("h3")?.textContent?.trim() || "";
            const btn = card.querySelector(".btn-adicionar");
            const livroBanco = encontrarLivroNoBanco(titulo);

            const salvo = livroBanco
                ? estaSalvo(livroBanco.status)
                : estanteLocal.includes(normalizar(titulo));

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

            // Atualiza estado offline no localStorage
            const chave = normalizar(titulo);
            let estanteLocal = JSON.parse(
                localStorage.getItem("estanteOfflineIds") || "[]",
            ).map(String);
            if (proximoSalvo) {
                if (!estanteLocal.includes(chave)) estanteLocal.push(chave);
            } else {
                estanteLocal = estanteLocal.filter((item) => item !== chave);
            }
            localStorage.setItem(
                "estanteOfflineIds",
                JSON.stringify(estanteLocal),
            );

            // Atualiza no Spring Boot se existir no banco
            let livroBanco = encontrarLivroNoBanco(titulo);
            if (!livroBanco && livrosApi.length === 0) {
                try {
                    const respLista = await fetch(API_URL);
                    if (respLista.ok) {
                        livrosApi = await respLista.json();
                        livroBanco = encontrarLivroNoBanco(titulo);
                    }
                } catch (_) {}
            }

            if (livroBanco && livroBanco.id) {
                try {
                    const resp = await fetch(
                        `${API_URL}/${livroBanco.id}/status`,
                        {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(novoStatus),
                        },
                    );
                    if (resp.ok) {
                        livroBanco.status = novoStatus;
                    }
                } catch (erro) {
                    console.warn(
                        "Back-end offline ao salvar status do index:",
                        erro,
                    );
                }
            }
        });
    });

    sincronizarEstadoInicial();
});

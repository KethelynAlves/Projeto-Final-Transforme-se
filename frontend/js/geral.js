document.addEventListener("DOMContentLoaded", () => {
    const btnHamburguer = document.getElementById("btnHamburguer");
    const menuPrincipal = document.getElementById("menuPrincipal");

    // --- 1. ESTANTE SEPARADA POR USUÁRIO NO LOCALSTORAGE ---
    const CHAVE_ESTANTE_USUARIOS = "entrelinhasEstantePorUsuario";

    function obterChaveUsuarioEstante(userObj = null) {
        try {
            const raw = userObj
                ? JSON.stringify(userObj)
                : localStorage.getItem("usuarioLogado");
            if (!raw) return "visitante";
            const u = JSON.parse(raw);
            if (u && u.modoOffline) return "visitante";
            const identificador = String(
                u?.email || u?.id || u?.nome || "visitante",
            )
                .toLowerCase()
                .trim();
            return identificador ? `conta:${identificador}` : "visitante";
        } catch (_) {
            return "visitante";
        }
    }

    function limparEstanteUsuario(userObj = null) {
        const chaveUser = obterChaveUsuarioEstante(userObj);
        try {
            const todoMapa = JSON.parse(
                localStorage.getItem(CHAVE_ESTANTE_USUARIOS) || "{}",
            );
            if (todoMapa && typeof todoMapa === "object") {
                delete todoMapa[chaveUser];
                localStorage.setItem(
                    CHAVE_ESTANTE_USUARIOS,
                    JSON.stringify(todoMapa),
                );
            }
        } catch (_) {
            // Ignora erro de storage
        }
    }

    function chaveTituloEstante(livro) {
        return `titulo:${String(livro?.titulo || "")
            .toLowerCase()
            .trim()}`;
    }

    function chaveItemEstante(livro) {
        if (
            livro &&
            livro.id !== undefined &&
            livro.id !== null &&
            String(livro.id).trim() !== ""
        ) {
            return `id:${String(livro.id).trim()}`;
        }
        return chaveTituloEstante(livro);
    }

    function lerMapaEstanteUsuarioAtual() {
        const chaveUser = obterChaveUsuarioEstante();
        try {
            const todoMapa = JSON.parse(
                localStorage.getItem(CHAVE_ESTANTE_USUARIOS) || "{}",
            );
            return todoMapa[chaveUser] &&
                typeof todoMapa[chaveUser] === "object"
                ? todoMapa[chaveUser]
                : {};
        } catch (_) {
            return {};
        }
    }

    window.EntrelinhasEstanteUsuario = {
        obterChaveUsuario: obterChaveUsuarioEstante,
        obterStatus(livro) {
            const mapaUser = lerMapaEstanteUsuarioAtual();
            const chaveLivro = chaveItemEstante(livro);
            if (Object.prototype.hasOwnProperty.call(mapaUser, chaveLivro)) {
                if (
                    chaveLivro.startsWith("id:") &&
                    chaveTituloEstante(livro) !== "titulo:" &&
                    !Object.prototype.hasOwnProperty.call(
                        mapaUser,
                        chaveTituloEstante(livro),
                    )
                ) {
                    window.EntrelinhasEstanteUsuario.salvarStatus(
                        livro,
                        mapaUser[chaveLivro],
                    );
                }
                return mapaUser[chaveLivro];
            }
            const chaveTitulo = chaveTituloEstante(livro);
            if (Object.prototype.hasOwnProperty.call(mapaUser, chaveTitulo)) {
                return mapaUser[chaveTitulo];
            }
            return "Fora da estante";
        },
        salvarStatus(livro, novoStatus) {
            const chaveUser = obterChaveUsuarioEstante();
            const chaveLivro = chaveItemEstante(livro);
            let todoMapa = {};
            try {
                todoMapa = JSON.parse(
                    localStorage.getItem(CHAVE_ESTANTE_USUARIOS) || "{}",
                );
            } catch (_) {
                todoMapa = {};
            }
            if (
                !todoMapa[chaveUser] ||
                typeof todoMapa[chaveUser] !== "object"
            ) {
                todoMapa[chaveUser] = {};
            }
            todoMapa[chaveUser][chaveLivro] = novoStatus;
            const chaveTitulo = chaveTituloEstante(livro);
            if (chaveTitulo !== "titulo:") {
                todoMapa[chaveUser][chaveTitulo] = novoStatus;
            }
            localStorage.setItem(
                CHAVE_ESTANTE_USUARIOS,
                JSON.stringify(todoMapa),
            );
        },
        aplicarEmLista(listaLivros) {
            if (!Array.isArray(listaLivros)) return [];
            return listaLivros.map((livro) => ({
                ...livro,
                status: window.EntrelinhasEstanteUsuario.obterStatus(livro),
            }));
        },
    };

    const CHAVE_CATALOGO_OFFLINE = "entrelinhasCatalogoOffline";
    const CHAVE_LIVROS_CRIADOS_OFFLINE = "livrosCriadosOffline";

    function normalizarChaveTitulo(titulo) {
        return String(titulo || "")
            .toLowerCase()
            .trim();
    }

    window.EntrelinhasCatalogoOffline = {
        registrarLivros(lista) {
            if (!Array.isArray(lista) || lista.length === 0) return;
            let atual = [];
            try {
                atual = JSON.parse(
                    localStorage.getItem(CHAVE_CATALOGO_OFFLINE) || "[]",
                );
            } catch (_) {
                atual = [];
            }
            const mapa = new Map();
            atual.forEach((l) => {
                if (l && l.titulo) mapa.set(normalizarChaveTitulo(l.titulo), l);
            });
            lista.forEach((l) => {
                if (!l || !l.titulo) return;
                const chave = normalizarChaveTitulo(l.titulo);
                const existente = mapa.get(chave) || {};
                mapa.set(chave, { ...existente, ...l });
            });
            localStorage.setItem(
                CHAVE_CATALOGO_OFFLINE,
                JSON.stringify(Array.from(mapa.values())),
            );
        },
        obterTodos() {
            let base = [];
            let criados = [];
            try {
                base = JSON.parse(
                    localStorage.getItem(CHAVE_CATALOGO_OFFLINE) || "[]",
                );
            } catch (_) {
                base = [];
            }
            try {
                criados = JSON.parse(
                    localStorage.getItem(CHAVE_LIVROS_CRIADOS_OFFLINE) || "[]",
                );
            } catch (_) {
                criados = [];
            }
            const mapa = new Map();
            [...base, ...criados].forEach((l) => {
                if (l && l.titulo) mapa.set(normalizarChaveTitulo(l.titulo), l);
            });
            return Array.from(mapa.values());
        },
    };

    const rawUser = localStorage.getItem("usuarioLogado");
    const usuario = rawUser ? JSON.parse(rawUser) : null;

    const menu =
        document.getElementById("menuPrincipal") ||
        document.querySelector("nav.menu");
    if (!menu) return;

    const links = Array.from(menu.querySelectorAll("a"));
    const linkEntrar =
        menu.querySelector(".btn-entrar") ||
        links.find((a) => a.textContent.trim().toLowerCase() === "entrar");
    const linkPerfil = links.find(
        (a) =>
            a.textContent.trim().toLowerCase() === "perfil" ||
            a.getAttribute("href") === "#",
    );

    if (usuario && usuario.nome) {
        if (linkEntrar) linkEntrar.style.display = "none";
        if (linkPerfil) {
            linkPerfil.textContent = usuario.nome;
            linkPerfil.href = "#perfil";
            linkPerfil.addEventListener("click", (e) => {
                e.preventDefault();
                abrirDrawerPerfil(usuario);
            });
        }
    }

    function criarDrawerSeNaoExistir() {
        if (document.getElementById("drawerPerfil")) return;

        const overlay = document.createElement("div");
        overlay.id = "drawerPerfilOverlay";
        overlay.style.cssText =
            "position:fixed;inset:0;background:rgba(0,0,0,0.35);display:none;z-index:998;";

        const drawer = document.createElement("aside");
        drawer.id = "drawerPerfil";
        drawer.style.cssText =
            "position:fixed;top:0;right:-340px;width:320px;max-width:90vw;height:100vh;background:#FFF9F7;box-shadow:-6px 0 24px rgba(0,0,0,0.12);padding:24px;z-index:999;transition:right 0.25s ease;display:flex;flex-direction:column;gap:16px;";

        drawer.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #eadcdd;padding-bottom:12px;">
                <h3 style="margin:0;color:#40343a;">Meu Perfil</h3>
                <button type="button" id="fecharDrawerPerfil" style="background:none;border:none;font-size:24px;cursor:pointer;color:#814b5b;">&times;</button>
            </div>
            <div id="conteudoDrawerPerfil" style="display:flex;flex-direction:column;gap:10px;color:#40343a;"></div>
            <div style="margin-top:auto;display:flex;flex-direction:column;gap:10px;">
                <a href="minhaEstante.html" id="irPreferidosDrawer" style="display:block;text-align:center;padding:10px 14px;border-radius:10px;background:#814b5b;color:#fff;text-decoration:none;font-weight:600;">Ir para Preferidos</a>
                <button type="button" id="btnSairConta" style="padding:10px 14px;border-radius:10px;border:1px solid #814b5b;background:transparent;color:#814b5b;font-weight:600;cursor:pointer;">Sair</button>
            </div>
        `;

        document.body.appendChild(overlay);
        document.body.appendChild(drawer);

        const fechar = () => {
            drawer.style.right = "-340px";
            overlay.style.display = "none";
        };

        overlay.addEventListener("click", fechar);
        drawer
            .querySelector("#fecharDrawerPerfil")
            .addEventListener("click", fechar);
        drawer.querySelector("#btnSairConta").addEventListener("click", () => {
            localStorage.removeItem("usuarioLogado");
            window.location.reload();
        });
    }

    if (btnHamburguer && menuPrincipal) {
        const icone = btnHamburguer.querySelector("i");

        btnHamburguer.addEventListener("click", () => {
            const estaAberto = menuPrincipal.classList.toggle("aberto");
            btnHamburguer.setAttribute("aria-expanded", estaAberto);
            btnHamburguer.setAttribute(
                "aria-label",
                estaAberto ? "Fechar menu" : "Abrir menu",
            );

            if (icone) {
                icone.classList.toggle("bx-menu", !estaAberto);
                icone.classList.toggle("bx-x", estaAberto);
            }
        });

        menuPrincipal.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                menuPrincipal.classList.remove("aberto");
                btnHamburguer.setAttribute("aria-expanded", "false");
                if (icone) {
                    icone.classList.add("bx-menu");
                    icone.classList.remove("bx-x");
                }
            });
        });
    }

    function abrirDrawerPerfil(user) {
        criarDrawerSeNaoExistir();
        const overlay = document.getElementById("drawerPerfilOverlay");
        const drawer = document.getElementById("drawerPerfil");
        const conteudo = document.getElementById("conteudoDrawerPerfil");

        const naMesmaPastaPages = window.location.pathname.includes("/pages/");
        const linkEstante = document.getElementById("irPreferidosDrawer");
        if (linkEstante) {
            linkEstante.href = naMesmaPastaPages
                ? "minhaEstante.html"
                : "pages/minhaEstante.html";
        }

        async function obterQuantidadeLivrosSalvos() {
            const statusAtivos = [
                "não iniciado",
                "nao iniciado",
                "leitura iniciada",
                "incompleto",
                "lendo",
                "concluído",
                "concluido",
                "completo",
                "lido",
            ];

            try {
                const resp = await fetch("http://localhost:8080/api/livros");
                if (!resp.ok) throw new Error("Falha ao buscar livros");
                let livros = await resp.json();
                window.EntrelinhasCatalogoOffline?.registrarLivros(livros);
                if (window.EntrelinhasEstanteUsuario) {
                    livros =
                        window.EntrelinhasEstanteUsuario.aplicarEmLista(livros);
                }
                return livros.filter((livro) =>
                    statusAtivos.includes(
                        String(livro.status || "")
                            .trim()
                            .toLowerCase(),
                    ),
                ).length;
            } catch (_) {
                const livrosOffline =
                    window.EntrelinhasCatalogoOffline?.obterTodos() || [];
                if (
                    livrosOffline.length > 0 &&
                    window.EntrelinhasEstanteUsuario
                ) {
                    return window.EntrelinhasEstanteUsuario.aplicarEmLista(
                        livrosOffline,
                    ).filter((livro) =>
                        statusAtivos.includes(
                            String(livro.status || "")
                                .trim()
                                .toLowerCase(),
                        ),
                    ).length;
                }

                const chaveUser =
                    window.EntrelinhasEstanteUsuario?.obterChaveUsuario?.() ||
                    "visitante";
                const mapaTodo = JSON.parse(
                    localStorage.getItem("entrelinhasEstantePorUsuario") ||
                        "{}",
                );
                const mapaUser = mapaTodo[chaveUser] || {};
                const chavesTitulo = Object.entries(mapaUser).filter(
                    ([k, st]) =>
                        k.startsWith("titulo:") &&
                        statusAtivos.includes(
                            String(st || "")
                                .trim()
                                .toLowerCase(),
                        ),
                );
                return chavesTitulo.length;
            }
        }

        function renderizarInfoBasica(usuarioAtual) {
            conteudo.innerHTML = `
                <p style="margin:0;"><strong>Nome:</strong> <span id="perfilNomeTexto">${usuarioAtual.nome}</span></p>
                <p style="margin:0;"><strong>E-mail:</strong> <span id="perfilEmailTexto">${usuarioAtual.email || "Não informado"}</span></p>
                <p style="margin:0;"><strong>Livros salvos:</strong> <span id="perfilQtdLivrosSalvos">Carregando...</span></p>

                <div style="display:flex;gap:8px;margin-top:10px;">
                    <button type="button" id="btnEditarConta" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #814b5b;background:#fff;color:#814b5b;font-weight:600;cursor:pointer;">
                        Editar conta
                    </button>
                    <button type="button" id="btnExcluirConta" style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid #b3261e;background:#fff5f5;color:#b3261e;font-weight:600;cursor:pointer;">
                        Excluir conta
                    </button>
                </div>

                <div id="areaEdicaoConta" style="display:none;flex-direction:column;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #eadcdd;">
                    <label style="font-size:12px;font-weight:700;">Novo nome</label>
                    <input type="text" id="inputEditarNome" value="${usuarioAtual.nome || ""}" style="padding:8px 10px;border:1px solid #d9b8c4;border-radius:8px;" />

                    <label style="font-size:12px;font-weight:700;">Novo e-mail</label>
                    <input type="email" id="inputEditarEmail" value="${usuarioAtual.email || ""}" style="padding:8px 10px;border:1px solid #d9b8c4;border-radius:8px;" />

                    <small id="erroEditarConta" style="display:none;color:#b3261e;font-size:12px;font-weight:600;"></small>

                    <div style="display:flex;gap:8px;margin-top:4px;">
                        <button type="button" id="btnSalvarEdicaoConta" style="flex:1;padding:8px;border-radius:8px;border:none;background:#814b5b;color:#fff;font-weight:600;cursor:pointer;">
                            Salvar
                        </button>
                        <button type="button" id="btnCancelarEdicaoConta" style="padding:8px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#444;cursor:pointer;">
                            Cancelar
                        </button>
                    </div>
                </div>

                <div id="areaConfirmarExclusao" style="display:none;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border-radius:8px;background:#fff5f5;border:1px solid #f2b8b5;">
                    <p style="margin:0;font-size:13px;color:#b3261e;font-weight:600;">Tem certeza que deseja excluir esta conta?</p>
                    <div style="display:flex;gap:8px;">
                        <button type="button" id="btnConfirmarExcluirConta" style="flex:1;padding:8px;border-radius:8px;border:none;background:#b3261e;color:#fff;font-weight:600;cursor:pointer;">
                            Sim, excluir
                        </button>
                        <button type="button" id="btnCancelarExcluirConta" style="padding:8px 10px;border-radius:8px;border:1px solid #ccc;background:#fff;color:#444;cursor:pointer;">
                            Cancelar
                        </button>
                    </div>
                </div>
            `;

            obterQuantidadeLivrosSalvos().then((qtd) => {
                const spanQtd = document.getElementById(
                    "perfilQtdLivrosSalvos",
                );
                if (spanQtd) {
                    spanQtd.textContent = `${qtd} ${qtd === 1 ? "livro" : "livros"}`;
                }
            });

            const areaEdicao = document.getElementById("areaEdicaoConta");
            const areaExclusao = document.getElementById(
                "areaConfirmarExclusao",
            );
            const erroEditar = document.getElementById("erroEditarConta");

            document
                .getElementById("btnEditarConta")
                .addEventListener("click", () => {
                    areaExclusao.style.display = "none";
                    areaEdicao.style.display =
                        areaEdicao.style.display === "flex" ? "none" : "flex";
                });

            document
                .getElementById("btnCancelarEdicaoConta")
                .addEventListener("click", () => {
                    areaEdicao.style.display = "none";
                    erroEditar.style.display = "none";
                });

            document
                .getElementById("btnSalvarEdicaoConta")
                .addEventListener("click", async () => {
                    const novoNome = document
                        .getElementById("inputEditarNome")
                        .value.trim();
                    const novoEmail = document
                        .getElementById("inputEditarEmail")
                        .value.trim();

                    if (!novoNome || !novoEmail) {
                        erroEditar.textContent = "Preencha nome e e-mail.";
                        erroEditar.style.display = "block";
                        return;
                    }

                    let usuarioAtualizado = {
                        ...usuarioAtual,
                        nome: novoNome,
                        email: novoEmail,
                    };

                    if (usuarioAtual.id && !usuarioAtual.modoOffline) {
                        try {
                            const resp = await fetch(
                                `http://localhost:8080/api/usuarios/${usuarioAtual.id}`,
                                {
                                    method: "PUT",
                                    headers: {
                                        "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify(usuarioAtualizado),
                                },
                            );
                            if (resp.ok) {
                                const dadosApi = await resp
                                    .json()
                                    .catch(() => null);
                                if (dadosApi)
                                    usuarioAtualizado = {
                                        ...usuarioAtualizado,
                                        ...dadosApi,
                                    };
                            }
                        } catch (e) {
                            console.warn(
                                "Back-end offline ao editar conta; salvando localmente:",
                                e,
                            );
                        }
                    }

                    localStorage.setItem(
                        "usuarioLogado",
                        JSON.stringify(usuarioAtualizado),
                    );
                    if (linkPerfil)
                        linkPerfil.textContent = usuarioAtualizado.nome;
                    renderizarInfoBasica(usuarioAtualizado);
                });

            document
                .getElementById("btnExcluirConta")
                .addEventListener("click", () => {
                    areaEdicao.style.display = "none";
                    areaExclusao.style.display =
                        areaExclusao.style.display === "flex" ? "none" : "flex";
                });

            document
                .getElementById("btnCancelarExcluirConta")
                .addEventListener("click", () => {
                    areaExclusao.style.display = "none";
                });

            document
                .getElementById("btnConfirmarExcluirConta")
                .addEventListener("click", async () => {
                    const btnConfirmar = document.getElementById(
                        "btnConfirmarExcluirConta",
                    );
                    if (btnConfirmar) btnConfirmar.disabled = true;

                    let idParaExcluir = usuarioAtual.id;
                    let excluiuNoBanco = false;

                    try {
                        if (!idParaExcluir && usuarioAtual.email) {
                            const respLista = await fetch(
                                "http://localhost:8080/api/usuarios",
                            );
                            if (respLista.ok) {
                                const listaUsuarios = await respLista.json();
                                const encontrado = listaUsuarios.find(
                                    (u) =>
                                        String(u.email || "")
                                            .toLowerCase()
                                            .trim() ===
                                        String(usuarioAtual.email)
                                            .toLowerCase()
                                            .trim(),
                                );
                                if (encontrado) {
                                    idParaExcluir = encontrado.id;
                                }
                            }
                        }

                        if (idParaExcluir) {
                            const respDel = await fetch(
                                `http://localhost:8080/api/usuarios/${idParaExcluir}`,
                                {
                                    method: "DELETE",
                                },
                            );

                            if (
                                respDel.ok ||
                                respDel.status === 204 ||
                                respDel.status === 404
                            ) {
                                excluiuNoBanco = true;
                            }
                        } else {
                            excluiuNoBanco = true;
                        }
                    } catch (e) {
                        console.warn(
                            "Back-end offline ao excluir conta; removendo sessão local:",
                            e,
                        );
                        excluiuNoBanco = true;
                    } finally {
                        limparEstanteUsuario(usuarioAtual);
                        localStorage.removeItem("usuarioLogado");
                        if (excluiuNoBanco) {
                            window.location.href = naMesmaPastaPages
                                ? "login.html"
                                : "pages/login.html";
                        } else if (btnConfirmar) {
                            btnConfirmar.disabled = false;
                        }
                    }
                });
        }

        renderizarInfoBasica(user);
        overlay.style.display = "block";
        drawer.style.right = "0";
    }

    async function copiarTextoSeguro(texto) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(texto);
                return true;
            } catch (_) {}
        }

        try {
            const areaTemp = document.createElement("textarea");
            areaTemp.value = texto;
            areaTemp.setAttribute("readonly", "");
            areaTemp.style.position = "fixed";
            areaTemp.style.opacity = "0";
            document.body.appendChild(areaTemp);
            areaTemp.select();
            const copiou = document.execCommand("copy");
            document.body.removeChild(areaTemp);
            return Boolean(copiou);
        } catch (_) {
            return false;
        }
    }

    function configurarBotaoIndicarNoModal(modal, livro) {
        if (!modal || !livro) return;

        let btnIndicar =
            modal.querySelector(".btn-recommend") ||
            modal.querySelector("#btnIndicarLivro") ||
            modal.querySelector('[data-acao="indicar"]') ||
            Array.from(modal.querySelectorAll("button")).find((b) =>
                b.textContent.toLowerCase().includes("indicar"),
            );

        if (!btnIndicar) {
            const alvoBotoes =
                modal.querySelector(".btn-save")?.parentElement ||
                modal.querySelector(".modal-info") ||
                modal;
            btnIndicar = document.createElement("button");
            btnIndicar.type = "button";
            btnIndicar.className = "btn-recommend";
            btnIndicar.textContent = "Indicar para alguém";
            alvoBotoes.appendChild(btnIndicar);
        }

        if (!btnIndicar.dataset.textoOriginal) {
            btnIndicar.dataset.textoOriginal = btnIndicar.textContent.trim();
        }

        const novoBotao = btnIndicar.cloneNode(true);
        btnIndicar.replaceWith(novoBotao);

        novoBotao.addEventListener("click", async () => {
            const titulo = (
                modal.querySelector("#modalTitle")?.textContent ||
                livro.titulo ||
                ""
            ).trim();
            const autor = (
                modal.querySelector("#modalAuthor")?.textContent ||
                livro.autor ||
                ""
            ).trim();

            const textoIndicacao = autor
                ? `Indicação de leitura: "${titulo}" — ${autor} (Entrelinhas)`
                : `Indicação de leitura: "${titulo}" (Entrelinhas)`;

            const ok = await copiarTextoSeguro(textoIndicacao);

            let aviso = modal.querySelector("#avisoCopiaIndicacao");
            if (!aviso) {
                aviso = document.createElement("small");
                aviso.id = "avisoCopiaIndicacao";
                aviso.style.cssText =
                    "display:block;margin-top:8px;margin-bottom:8px;font-size:12px;font-weight:600;color:#814b5b;";
                novoBotao.insertAdjacentElement("afterend", aviso);
            }

            if (ok) {
                novoBotao.textContent = "✓ Copiado!";
                aviso.textContent = `"${titulo}" copiado para a área de transferência.`;
            } else {
                aviso.textContent = `Título para copiar: ${titulo}`;
            }

            setTimeout(() => {
                novoBotao.textContent =
                    novoBotao.dataset.textoOriginal || "Indicar para alguém";
            }, 2000);
        });
    }

    const CHAVE_AVALIACOES_STORAGE = "entrelinhasAvaliacoesLivros";

    const AVALIACOES_INICIAIS_5_LIVROS = {
        0: [
            {
                autor: "Marina Souza",
                nota: 5,
                texto: "Leitura super leve e envolvente, prende do início ao fim.",
            },
            {
                autor: "Lucas Ferreira",
                nota: 4,
                texto: "História muito criativa e fácil de acompanhar.",
            },
        ],
        1: [
            {
                autor: "Camila Rocha",
                nota: 5,
                texto: "Emocionante e bem escrita, daquelas leituras que marcam.",
            },
        ],
        2: [
            {
                autor: "Rafael Lima",
                nota: 5,
                texto: "Ótimo ritmo e personagens cativantes.",
            },
            {
                autor: "Beatriz Alves",
                nota: 4,
                texto: "Gostei bastante da trama e das escolhas dos personagens.",
            },
        ],
        3: [
            {
                autor: "Diego Santos",
                nota: 4,
                texto: "Reflexões muito boas e leitura fluida.",
            },
        ],
        4: [
            {
                autor: "Ana Clara",
                nota: 5,
                texto: "Recomendo demais! História forte e difícil de largar.",
            },
        ],
    };

    function obterUsuarioContaLogada() {
        try {
            const raw = localStorage.getItem("usuarioLogado");
            if (!raw) return null;
            const userObj = JSON.parse(raw);
            if (!userObj || !userObj.nome) return null;
            if (userObj.modoOffline) return null;
            return userObj;
        } catch (_) {
            return null;
        }
    }

    function chaveAvaliacaoLivro(livro, indiceLivro = 0) {
        const tituloLimpo = String(livro?.titulo || `livro-${indiceLivro}`)
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "-");
        return livro?.id
            ? `id-${livro.id}-${tituloLimpo}`
            : `titulo-${tituloLimpo}`;
    }

    function lerAvaliacoesLivro(
        livro,
        indiceLivro = 0,
        incluirIniciais = true,
    ) {
        let mapa = {};
        try {
            mapa = JSON.parse(
                localStorage.getItem(CHAVE_AVALIACOES_STORAGE) || "{}",
            );
        } catch (_) {
            mapa = {};
        }

        const chave = chaveAvaliacaoLivro(livro, indiceLivro);
        if (Array.isArray(mapa[chave])) {
            return mapa[chave];
        }

        if (!incluirIniciais) {
            return [];
        }

        const baseInicial = AVALIACOES_INICIAIS_5_LIVROS[indiceLivro] || [];
        mapa[chave] = [...baseInicial];
        localStorage.setItem(CHAVE_AVALIACOES_STORAGE, JSON.stringify(mapa));
        return mapa[chave];
    }

    function salvarListaAvaliacoesLivro(livro, indiceLivro = 0, novaLista) {
        let mapa = {};
        try {
            mapa = JSON.parse(
                localStorage.getItem(CHAVE_AVALIACOES_STORAGE) || "{}",
            );
        } catch (_) {
            mapa = {};
        }

        const chave = chaveAvaliacaoLivro(livro, indiceLivro);
        mapa[chave] = Array.isArray(novaLista) ? novaLista : [];
        localStorage.setItem(CHAVE_AVALIACOES_STORAGE, JSON.stringify(mapa));
        return mapa[chave];
    }

    function gravarAvaliacaoLivro(
        livro,
        indiceLivro = 0,
        novaAvaliacao,
        incluirIniciais = true,
    ) {
        const listaAtual = [
            ...lerAvaliacoesLivro(livro, indiceLivro, incluirIniciais),
        ];
        listaAtual.unshift(novaAvaliacao);
        return salvarListaAvaliacoesLivro(livro, indiceLivro, listaAtual);
    }

    function removerAvaliacaoLivro(
        livro,
        indiceLivro = 0,
        indiceComentario,
        incluirIniciais = true,
    ) {
        const listaAtual = [
            ...lerAvaliacoesLivro(livro, indiceLivro, incluirIniciais),
        ];
        if (indiceComentario < 0 || indiceComentario >= listaAtual.length) {
            return listaAtual;
        }
        listaAtual.splice(indiceComentario, 1);
        return salvarListaAvaliacoesLivro(livro, indiceLivro, listaAtual);
    }

    function calcularMediaAvaliacoes(avaliacoes, notaFallback = null) {
        if (!Array.isArray(avaliacoes) || avaliacoes.length === 0) {
            return notaFallback ? Number(notaFallback).toFixed(1) : "0.0";
        }
        const soma = avaliacoes.reduce(
            (total, item) => total + Number(item.nota || 0),
            0,
        );
        return (soma / avaliacoes.length).toFixed(1);
    }

    function estrelasTexto(nota) {
        const qtd = Math.max(1, Math.min(5, Math.round(Number(nota) || 0)));
        return "★".repeat(qtd) + "☆".repeat(5 - qtd);
    }

    function sincronizarNotaCard(tituloLivro, mediaFormatada) {
        const alvo = String(tituloLivro || "")
            .toLowerCase()
            .trim();
        if (!alvo) return;

        document.querySelectorAll(".card-livro").forEach((card) => {
            const tituloCard = String(
                card.querySelector("h3")?.textContent || "",
            )
                .toLowerCase()
                .trim();
            if (tituloCard === alvo) {
                const spanNota = card.querySelector(".nota");
                const spanEstrelas = card.querySelector(".estrelas");
                if (spanNota) spanNota.textContent = mediaFormatada;
                if (spanEstrelas)
                    spanEstrelas.textContent = estrelasTexto(mediaFormatada);
            }
        });
    }

    window.EntrelinhasAvaliacoes = {
        montarNoModal({ modal, livro, indiceLivro = 0, modoOnline = false }) {
            if (!modal || !livro) return;

            const destino =
                modal.querySelector(".modal-info") ||
                modal.querySelector(".modal-body") ||
                modal.querySelector(".modal-box") ||
                modal;

            let secao = destino.querySelector(".secao-avaliacoes-modal");
            if (!secao) {
                secao = document.createElement("div");
                secao.className = "secao-avaliacoes-modal";
                destino.appendChild(secao);
            }

            const incluirIniciais = !modoOnline;
            let avaliacoes = lerAvaliacoesLivro(
                livro,
                indiceLivro,
                incluirIniciais,
            );
            let notaEscolhida = 5;
            const contaAtiva = obterUsuarioContaLogada();
            const estaEmPages = window.location.pathname.includes("/pages/");
            const linkLogin = estaEmPages ? "login.html" : "pages/login.html";
            const chaveContaAtiva = obterChaveUsuarioEstante(contaAtiva);
            const emailContaAtiva = String(contaAtiva?.email || "")
                .trim()
                .toLowerCase();

            configurarBotaoIndicarNoModal(modal, livro);

            function renderizar() {
                const media = calcularMediaAvaliacoes(avaliacoes, livro.nota);
                sincronizarNotaCard(livro.titulo, media);

                secao.innerHTML = `
                    <div class="cabecalho-avaliacoes">
                        <h4>Avaliações e comentários (${avaliacoes.length})</h4>
                        <span class="resumo-nota-media">★ ${media} / 5.0</span>
                    </div>

                    ${
                        contaAtiva
                            ? `
                        <form class="form-avaliacao-modal" id="formAvaliacaoLivro">
                            <div class="seletor-estrelas-form" aria-label="Nota de 1 a 5 estrelas">
                                ${[1, 2, 3, 4, 5]
                                    .map(
                                        (n) => `
                                    <button
                                        type="button"
                                        class="btn-estrela-nota ${n <= notaEscolhida ? "ativa" : ""}"
                                        data-nota="${n}"
                                        aria-label="${n} estrela${n > 1 ? "s" : ""}"
                                    >★</button>
                                `,
                                    )
                                    .join("")}
                            </div>

                            <textarea
                                id="campoComentarioLivro"
                                rows="3"
                                placeholder="Escreva seu comentário sobre este livro..."
                                style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid #e2c4ce;font-family:inherit;font-size:13px;resize:vertical;"
                            ></textarea>
                            <small class="erro-avaliacao-modal" id="erroComentarioLivro"></small>

                            <div style="margin-top:10px;display:flex;justify-content:flex-end;">
                                <button
                                    type="submit"
                                    style="padding:8px 18px;border-radius:20px;border:none;background:#8d5367;color:#fff;font-weight:700;font-size:13px;cursor:pointer;"
                                >
                                    Enviar avaliação
                                </button>
                            </div>
                        </form>
                    `
                            : `
                        <div class="aviso-login-comentario">
                            Faça login na sua conta para avaliar e comentar.
                            <a href="${linkLogin}">Entrar</a>
                        </div>
                    `
                    }

                    <div class="lista-comentarios-modal">
                        ${
                            avaliacoes.length === 0
                                ? `<p style="font-size:13px;color:#786b72;">Ainda não há comentários para este livro.</p>`
                                : avaliacoes
                                      .map((item, idx) => {
                                          const ehDoUsuarioAtual =
                                              Boolean(contaAtiva) &&
                                              ((item.autorChave &&
                                                  item.autorChave ===
                                                      chaveContaAtiva) ||
                                                  (!item.autorChave &&
                                                      item.autorEmail &&
                                                      emailContaAtiva &&
                                                      String(item.autorEmail)
                                                          .trim()
                                                          .toLowerCase() ===
                                                          emailContaAtiva));

                                          return `
                                    <article class="item-comentario">
                                        <div class="item-comentario-topo">
                                            <span class="item-comentario-autor">${item.autor}</span>
                                            <div style="display:flex;align-items:center;gap:8px;">
                                                <span class="item-comentario-estrelas">${estrelasTexto(item.nota)} (${item.nota}.0)</span>
                                                ${
                                                    ehDoUsuarioAtual
                                                        ? `
                                                    <button
                                                        type="button"
                                                        class="btn-excluir-avaliacao"
                                                        data-indice="${idx}"
                                                        style="padding:3px 9px;border-radius:6px;border:1px solid #e6b8b5;background:#fff5f5;color:#b3261e;font-size:11px;font-weight:700;cursor:pointer;"
                                                    >
                                                        Excluir
                                                    </button>
                                                `
                                                        : ""
                                                }
                                            </div>
                                        </div>
                                        <p class="item-comentario-texto">${item.texto}</p>
                                    </article>
                                `;
                                      })
                                      .join("")
                        }
                    </div>
                `;

                secao
                    .querySelectorAll(".btn-excluir-avaliacao")
                    .forEach((btnExc) => {
                        btnExc.addEventListener("click", () => {
                            const idxExc = Number(btnExc.dataset.indice);
                            avaliacoes = removerAvaliacaoLivro(
                                livro,
                                indiceLivro,
                                idxExc,
                                incluirIniciais,
                            );
                            livro.nota = Number(
                                calcularMediaAvaliacoes(avaliacoes, livro.nota),
                            );
                            renderizar();
                        });
                    });

                if (!contaAtiva) return;

                secao
                    .querySelectorAll(".btn-estrela-nota")
                    .forEach((btnEst) => {
                        btnEst.addEventListener("click", () => {
                            notaEscolhida = Number(btnEst.dataset.nota) || 5;
                            secao
                                .querySelectorAll(".btn-estrela-nota")
                                .forEach((b) => {
                                    b.classList.toggle(
                                        "ativa",
                                        Number(b.dataset.nota) <= notaEscolhida,
                                    );
                                });
                        });
                    });

                const form = secao.querySelector("#formAvaliacaoLivro");
                const textarea = secao.querySelector("#campoComentarioLivro");
                const erro = secao.querySelector("#erroComentarioLivro");

                textarea?.addEventListener("input", () => {
                    if (erro) {
                        erro.textContent = "";
                        erro.classList.remove("visivel");
                    }
                });

                form?.addEventListener("submit", (e) => {
                    e.preventDefault();
                    const texto = (textarea?.value || "").trim();

                    if (!texto) {
                        if (erro) {
                            erro.textContent =
                                "Digite um comentário antes de enviar.";
                            erro.classList.add("visivel");
                        }
                        return;
                    }

                    avaliacoes = gravarAvaliacaoLivro(
                        livro,
                        indiceLivro,
                        {
                            autor: contaAtiva.nome,
                            autorChave: chaveContaAtiva,
                            autorEmail: emailContaAtiva || null,
                            nota: notaEscolhida,
                            texto,
                        },
                        incluirIniciais,
                    );

                    livro.nota = Number(
                        calcularMediaAvaliacoes(avaliacoes, livro.nota),
                    );
                    renderizar();
                });
            }

            renderizar();
        },
    };
});

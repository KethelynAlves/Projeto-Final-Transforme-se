document.addEventListener("DOMContentLoaded", () => {
    const API_USUARIOS = "http://localhost:8080/api/usuarios";
    const form = document.querySelector("form");
    if (!form) return;

    form.setAttribute("novalidate", true);

    const ehCadastro = window.location.pathname.includes("cadastroConta.html");

    const btnModoOffline = document.getElementById("btnModoOffline");
    if (btnModoOffline) {
        btnModoOffline.addEventListener("click", () => {
            const sessaoVisitante = {
                nome: "Visitante",
                email: "modo-offline@entrelinhas.local",
                modoOffline: true,
            };
            localStorage.setItem(
                "usuarioLogado",
                JSON.stringify(sessaoVisitante),
            );
            window.location.href = "../index.html";
        });
    }

    function obterElementoErro(input) {
        if (!input) return null;
        let erroEl = input.parentElement.querySelector(".mensagem-erro-campo");
        if (!erroEl) {
            erroEl = document.createElement("small");
            erroEl.className = "mensagem-erro-campo";
            input.parentElement.appendChild(erroEl);
        }
        return erroEl;
    }

    function mostrarErroCampo(input, mensagem) {
        if (!input) return;
        input.classList.add("campo-invalido");
        const erroEl = obterElementoErro(input);
        if (erroEl) {
            erroEl.textContent = mensagem;
            erroEl.classList.add("visivel");
        }
    }

    function limparErroCampo(input) {
        if (!input) return;
        input.classList.remove("campo-invalido");
        const erroEl = input.parentElement.querySelector(
            ".mensagem-erro-campo",
        );
        if (erroEl) {
            erroEl.textContent = "";
            erroEl.classList.remove("visivel");
        }
    }

    function limparTodosErros() {
        form.querySelectorAll("input").forEach(limparErroCampo);
    }

    form.querySelectorAll("input").forEach((input) => {
        input.addEventListener("input", () => limparErroCampo(input));
    });

    function emailValido(valor) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
    }

    form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        limparTodosErros();

        const emailInput = document.getElementById("email");
        const senhaInput = document.getElementById("senha");
        const email = emailInput?.value.trim() || "";
        const senha = senhaInput?.value || "";

        let temErro = false;

        if (!email || !emailValido(email)) {
            mostrarErroCampo(emailInput, "E-mail inválido.");
            temErro = true;
        }

        if (!senha) {
            mostrarErroCampo(senhaInput, "Senha inválida.");
            temErro = true;
        }

        if (senha.length <= 6) {
            mostrarErroCampo(senhaInput, "A senha deve ter mais de 6 caracteres.");
            temErro = true;
            inputSenha?.focus();
            return;
        }

        if (ehCadastro) {
            const nomeInput = document.getElementById("nome");
            const confirmarInput = document.getElementById("confirmar-senha");
            const nome = nomeInput?.value.trim() || "";
            const confirmarSenha = confirmarInput?.value || "";

            if (!nome) {
                mostrarErroCampo(nomeInput, "Digite seu nome.");
                temErro = true;
            }

            if (senha && confirmarSenha !== senha) {
                mostrarErroCampo(confirmarInput, "As senhas não coincidem.");
                temErro = true;
            }

            if (temErro) return;

            try {
                const resp = await fetch(`${API_USUARIOS}/cadastro`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nome, email, senha }),
                });

                const dados = await resp.json().catch(() => ({}));

                if (resp.ok) {
                    window.location.href = "login.html";
                } else {
                    const msg = dados.erro || "Não foi possível criar a conta.";
                    if (
                        msg.toLowerCase().includes("e-mail") ||
                        msg.toLowerCase().includes("email")
                    ) {
                        mostrarErroCampo(emailInput, msg);
                    } else {
                        mostrarErroCampo(confirmarInput || senhaInput, msg);
                    }
                }
            } catch (erro) {
                console.error("Erro de conexão:", erro);
                mostrarErroCampo(
                    senhaInput,
                    "Servidor offline. Inicie o Spring Boot na porta 8080.",
                );
            }
        } else {
            if (temErro) return;

            try {
                const resp = await fetch(`${API_USUARIOS}/login`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, senha }),
                });

                const dados = await resp.json().catch(() => ({}));

                if (resp.ok) {
                    localStorage.setItem(
                        "usuarioLogado",
                        JSON.stringify(dados),
                    );
                    window.location.href = "../index.html";
                } else {
                    const msg = (dados.erro || "").toLowerCase();
                    if (msg.includes("e-mail") || msg.includes("email")) {
                        mostrarErroCampo(emailInput, dados.erro);
                    } else {
                        mostrarErroCampo(
                            senhaInput,
                            dados.erro || "E-mail ou senha inválidos.",
                        );
                    }
                }
            } catch (erro) {
                console.error("Erro de conexão:", erro);
                mostrarErroCampo(
                    senhaInput,
                    "Servidor offline. Inicie o Spring Boot na porta 8080.",
                );
            }
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const API_USUARIOS = 'http://localhost:8080/api/usuarios';
    const form = document.querySelector('form');
    if (!form) return;

    const ehCadastro = window.location.pathname.includes('cadastroConta.html');

    form.addEventListener('submit', async (evento) => {
        evento.preventDefault();

        const email = document.getElementById('email').value.trim();
        const senha = document.getElementById('senha').value;

        if (!email || !senha) return;

        if (ehCadastro) {
            const nome = document.getElementById('nome').value.trim();
            const confirmarSenha = document.getElementById('confirmar-senha').value;

            if (senha !== confirmarSenha) {
                alert('As senhas não coincidem!');
                return;
            }

            try {
                const resp = await fetch(`${API_USUARIOS}/cadastro`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nome, email, senha })
                });

                const dados = await resp.json().catch(() => ({}));

                if (resp.ok) {
                    alert('Conta criada com sucesso! Faça login para entrar.');
                    window.location.href = 'login.html';
                } else {
                    alert(dados.erro || 'Não foi possível criar a conta.');
                }
            } catch (erro) {
                console.error('Erro de conexão:', erro);
                alert('Servidor offline. Inicie o Spring Boot na porta 8080.');
            }
        } else {
            try {
                const resp = await fetch(`${API_USUARIOS}/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, senha })
                });

                const dados = await resp.json().catch(() => ({}));

                if (resp.ok) {
                    localStorage.setItem('usuarioLogado', JSON.stringify(dados));
                    alert(`Bem-vindo(a), ${dados.nome}!`);
                    window.location.href = '../index.html';
                } else {
                    alert(dados.erro || 'E-mail ou senha inválidos.');
                }
            } catch (erro) {
                console.error('Erro de conexão:', erro);
                alert('Servidor offline. Inicie o Spring Boot na porta 8080.');
            }
        }
    });
});
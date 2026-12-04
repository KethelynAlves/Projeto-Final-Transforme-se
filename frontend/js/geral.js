document.addEventListener('DOMContentLoaded', () => {
    
    const btnHamburguer = document.getElementById('btnHamburguer');
    const menuPrincipal = document.getElementById('menuPrincipal');


    const rawUser = localStorage.getItem('usuarioLogado');
    const usuario = rawUser ? JSON.parse(rawUser) : null;

    const menu = document.getElementById('menuPrincipal') || document.querySelector('nav.menu');
    if (!menu) return;

    const links = Array.from(menu.querySelectorAll('a'));
    const linkEntrar = menu.querySelector('.btn-entrar') || links.find(a => a.textContent.trim().toLowerCase() === 'entrar');
    const linkPerfil = links.find(a => a.textContent.trim().toLowerCase() === 'perfil' || a.getAttribute('href') === '#');

    if (usuario && usuario.nome) {
        if (linkEntrar) linkEntrar.style.display = 'none';
        if (linkPerfil) {
            linkPerfil.textContent = usuario.nome;
            linkPerfil.href = '#perfil';
            linkPerfil.addEventListener('click', (e) => {
                e.preventDefault();
                abrirDrawerPerfil(usuario);
            });
        }
    }

    function criarDrawerSeNaoExistir() {
        if (document.getElementById('drawerPerfil')) return;

        const overlay = document.createElement('div');
        overlay.id = 'drawerPerfilOverlay';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.35);display:none;z-index:998;';

        const drawer = document.createElement('aside');
        drawer.id = 'drawerPerfil';
        drawer.style.cssText = 'position:fixed;top:0;right:-340px;width:320px;max-width:90vw;height:100vh;background:#FFF9F7;box-shadow:-6px 0 24px rgba(0,0,0,0.12);padding:24px;z-index:999;transition:right 0.25s ease;display:flex;flex-direction:column;gap:16px;';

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
            drawer.style.right = '-340px';
            overlay.style.display = 'none';
        };

        overlay.addEventListener('click', fechar);
        drawer.querySelector('#fecharDrawerPerfil').addEventListener('click', fechar);
        drawer.querySelector('#btnSairConta').addEventListener('click', () => {
            localStorage.removeItem('usuarioLogado');
            window.location.reload();
        });
    }

    function abrirDrawerPerfil(user) {
        criarDrawerSeNaoExistir();
        const overlay = document.getElementById('drawerPerfilOverlay');
        const drawer = document.getElementById('drawerPerfil');
        const conteudo = document.getElementById('conteudoDrawerPerfil');

        const naMesmaPastaPages = window.location.pathname.includes('/pages/');
        const linkEstante = document.getElementById('irPreferidosDrawer');
        if (linkEstante) {
            linkEstante.href = naMesmaPastaPages ? 'minhaEstante.html' : 'pages/minhaEstante.html';
        }

        conteudo.innerHTML = `
            <p style="margin:0;"><strong>Nome:</strong> ${user.nome}</p>
            <p style="margin:0;"><strong>E-mail:</strong> ${user.email || 'Não informado'}</p>
        `;

        overlay.style.display = 'block';
        drawer.style.right = '0';
    }

    if (btnHamburguer && menuPrincipal) {
        const icone = btnHamburguer.querySelector('i');

        btnHamburguer.addEventListener('click', () => {
            const estaAberto = menuPrincipal.classList.toggle('aberto');
            btnHamburguer.setAttribute('aria-expanded', estaAberto);
            btnHamburguer.setAttribute('aria-label', estaAberto ? 'Fechar menu' : 'Abrir menu');

            if (icone) {
                icone.classList.toggle('bx-menu', !estaAberto);
                icone.classList.toggle('bx-x', estaAberto);
            }
        });

        // Fecha o menu ao clicar em qualquer link
        menuPrincipal.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                menuPrincipal.classList.remove('aberto');
                btnHamburguer.setAttribute('aria-expanded', 'false');
                if (icone) {
                    icone.classList.add('bx-menu');
                    icone.classList.remove('bx-x');
                }
            });
        });
    }

    

});
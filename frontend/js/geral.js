document.addEventListener('DOMContentLoaded', () => {
    
    const btnHamburguer = document.getElementById('btnHamburguer');
    const menuPrincipal = document.getElementById('menuPrincipal');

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
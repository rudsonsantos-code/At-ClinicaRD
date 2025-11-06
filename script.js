// Espera o DOM carregar para iniciar o script
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Definição da Classe Fila (Estrutura de Dados) ---
    // Usamos uma classe para encapsular a lógica da fila (FIFO - First-In, First-Out)
    class Fila {
        constructor() {
            this.items = []; // Armazena os elementos da fila
        }

        // Adiciona um item ao final da fila
        enqueue(element) {
            this.items.push(element);
        }

        // Remove e retorna o item do início da fila
        dequeue() {
            if (this.isEmpty()) {
                return null; // Retorna nulo se a fila estiver vazia
            }
            return this.items.shift();
        }

        // Verifica se a fila está vazia
        isEmpty() {
            return this.items.length === 0;
        }

        // Retorna o item no início da fila sem removê-lo
        peek() {
            if (this.isEmpty()) {
                return null;
            }
            return this.items[0];
        }

        // Retorna o tamanho da fila
        size() {
            return this.items.length;
        }

        // Retorna todos os itens (para exibição)
        getItems() {
            return [...this.items]; // Retorna uma cópia
        }
    }

    // --- 2. Estado da Aplicação (Variáveis Globais do Módulo) ---
    
    // Instanciando as filas para cada tipo de atendimento
    const filaPreferencial = new Fila();
    const filaExame = new Fila();
    const filaNormal = new Fila();

    // Contadores para gerar os números das senhas
    let contadoresSenha = {
        preferencial: 0,
        exame: 0,
        normal: 0
    };

    // Contador da regra de negócio (3-para-1)
    let atendimentosPrioritariosDesdeUltimoNormal = 0;

    // Histórico de senhas e cálculos de TMA
    const ultimasSenhasChamadas = []; // Armazena as 5 últimas senhas
    const atendimentosConcluidos = []; // Armazena { tipo, duracaoMs } para cálculo do TMA

    // --- 3. Seletores de Elementos do DOM ---
    // (Pegamos todos os elementos que vamos manipular)

    // Botões de Geração de Senha
    const btnPreferencial = document.getElementById('btnPreferencial');
    const btnExame = document.getElementById('btnExame');
    const btnNormal = document.getElementById('btnNormal');

    // Botão de Chamada (Atendente)
    const btnChamarProximo = document.getElementById('btnChamarProximo');

    // Displays das Listas de Fila
    const listaPreferencial = document.getElementById('lista-preferencial');
    const listaExame = document.getElementById('lista-exame');
    const listaNormal = document.getElementById('lista-normal');

    // Painel de Chamada Atual
    const senhaAtualDisplay = document.getElementById('senha-atual');

    // Painel de Histórico e Relatórios
    const ultimasSenhasDisplay = document.getElementById('ultimas-senhas');
    const tmaDisplay = document.getElementById('tma-display');
    const totalAtendidosDisplay = document.getElementById('total-atendidos');

    // Relógio
    const relogioDisplay = document.getElementById('relogio');

    // --- 4. Funções Principais ---

    /**
     * Atualiza o relógio na tela a cada segundo.
     */
    function iniciarRelogio() {
        setInterval(() => {
            const agora = new Date();
            relogioDisplay.textContent = agora.toLocaleTimeString('pt-BR');
        }, 1000);
    }

    /**
     * Gera uma nova senha, adiciona na fila correta e atualiza a tela.
     * @param {string} tipo - 'preferencial', 'exame' ou 'normal'
     */
    function gerarSenha(tipo) {
        // 1. Incrementar o contador específico
        contadoresSenha[tipo]++;
        const numero = contadoresSenha[tipo];
        
        // 2. Formatar a senha (ex: P-101, N-101)
        const prefixo = tipo.charAt(0).toUpperCase();
        const senha = `${prefixo}-${numero.toString().padStart(3, '0')}`;

        // 3. Adicionar na fila correta
        if (tipo === 'preferencial') {
            filaPreferencial.enqueue(senha);
        } else if (tipo === 'exame') {
            filaExame.enqueue(senha);
        } else if (tipo === 'normal') {
            filaNormal.enqueue(senha);
        }

        console.log(`Senha gerada: ${senha}`);
        
        // 4. Atualizar o display das filas
        atualizarDisplaysFilas();
    }

    /**
     * Renderiza o conteúdo atual das filas nas listas do HTML.
     */
    function atualizarDisplaysFilas() {
        // Função auxiliar para renderizar uma lista
        const renderizarLista = (fila, elementoLista) => {
            elementoLista.innerHTML = ''; // Limpa a lista atual
            const items = fila.getItems();

            if (items.length === 0) {
                elementoLista.innerHTML = '<li>(Vazio)</li>';
            } else {
                items.forEach(item => {
                    const li = document.createElement('li');
                    li.textContent = item;
                    elementoLista.appendChild(li);
                });
            }
        };

        // Atualiza cada lista
        renderizarLista(filaPreferencial, listaPreferencial);
        renderizarLista(filaExame, listaExame);
        renderizarLista(filaNormal, listaNormal);
    }

    /**
     * Lógica principal: Decide qual senha chamar com base na regra 3-para-1.
     */
    function chamarProximo() {
        let senhaChamada = null;
        let tipoAtendimento = null;

        // Flags para facilitar a leitura da lógica
        const temPreferencial = !filaPreferencial.isEmpty();
        const temExame = !filaExame.isEmpty();
        const temNormal = !filaNormal.isEmpty();

        // A regra: Pode chamar normal se (contador >= 3) OU (não há mais ninguém prioritário na fila)
        const podeChamarNormal = (atendimentosPrioritariosDesdeUltimoNormal >= 3) || (!temPreferencial && !temExame);

        // --- LÓGICA DE DECISÃO ---
        
        // 1. Prioridade Máxima: Preferencial
        if (temPreferencial) {
            senhaChamada = filaPreferencial.dequeue();
            tipoAtendimento = 'preferencial';
            atendimentosPrioritariosDesdeUltimoNormal++;
        
        // 2. Segunda Prioridade: Exame
        } else if (temExame) {
            senhaChamada = filaExame.dequeue();
            tipoAtendimento = 'exame';
            atendimentosPrioritariosDesdeUltimoNormal++;
        
        // 3. Terceira Prioridade: Normal (com regras)
        } else if (temNormal && podeChamarNormal) {
            senhaChamada = filaNormal.dequeue();
            tipoAtendimento = 'normal';
            atendimentosPrioritariosDesdeUltimoNormal = 0; // Zera o contador!
        
        // 4. Caso de Espera: Normal existe, mas prioritários não foram atendidos
        } else if (temNormal && !podeChamarNormal) {
            alert('Aguardando atendimento de mais senhas prioritárias para liberar a fila normal.');
            return; // Sai da função sem chamar ninguém

        // 5. Ninguém na fila
        } else {
            senhaAtualDisplay.textContent = '--';
            alert('Todas as filas estão vazias.');
            return; // Sai da função
        }

        // Se chegamos aqui, uma senha foi chamada
        if (senhaChamada) {
            console.log(`Chamando: ${senhaChamada} | Prioritários desde N: ${atendimentosPrioritariosDesdeUltimoNormal}`);
            
            // Simula o atendimento
            simularAtendimento(senhaChamada, tipoAtendimento);
            
            // Atualiza a tela
            atualizarDisplaysFilas();
        }
    }

    /**
     * Atualiza o painel principal e simula a duração do atendimento.
     * @param {string} senha - A senha chamada (ex: "P-101")
     * @param {string} tipo - O tipo da senha ("preferencial", "normal", etc.)
     */
    function simularAtendimento(senha, tipo) {
        // 1. Atualiza o painel principal
        senhaAtualDisplay.textContent = senha;

        // 2. Adiciona ao histórico de "Últimas Senhas"
        ultimasSenhasChamadas.unshift(senha); // Adiciona no início
        if (ultimasSenhasChamadas.length > 5) {
            ultimasSenhasChamadas.pop(); // Mantém apenas as 5 últimas
        }
        atualizarDisplayUltimasSenhas();

        // 3. Simula a duração do atendimento
        const inicioAtendimento = new Date();
        
        // Duração aleatória (entre 3 e 8 segundos) para simular o TMA
        const duracaoSimuladaMs = Math.floor(Math.random() * (8000 - 3000 + 1)) + 3000;
        
        setTimeout(() => {
            // Quando o atendimento "termina"
            const fimAtendimento = new Date();
            const duracaoRealMs = fimAtendimento - inicioAtendimento;

            // Registra para o cálculo do TMA
            atendimentosConcluidos.push({ tipo: tipo, duracaoMs: duracaoRealMs });

            // Atualiza os relatórios
            atualizarRelatorios();
        }, duracaoSimuladaMs);
    }

    /**
     * Atualiza o display das últimas senhas chamadas.
     */
    function atualizarDisplayUltimasSenhas() {
        ultimasSenhasDisplay.innerHTML = '';
        if (ultimasSenhasChamadas.length === 0) {
            ultimasSenhasDisplay.innerHTML = '<li>(Nenhuma)</li>';
        } else {
            ultimasSenhasChamadas.forEach(senha => {
                const li = document.createElement('li');
                li.textContent = senha;
                ultimasSenhasDisplay.appendChild(li);
            });
        }
    }

    /**
     * Calcula e exibe o TMA e o total de atendimentos.
     */
    function atualizarRelatorios() {
        const total = atendimentosConcluidos.length;
        totalAtendidosDisplay.textContent = total;

        if (total === 0) {
            tmaDisplay.textContent = "N/A";
            return;
        }

        // Calcula a média
        const somaDuracoes = atendimentosConcluidos.reduce((acc, atendimento) => acc + atendimento.duracaoMs, 0);
        const mediaMs = somaDuracoes / total;
        
        // Converte de milissegundos para segundos
        const mediaSegundos = (mediaMs / 1000).toFixed(1); // 1 casa decimal
        
        tmaDisplay.textContent = `${mediaSegundos} seg`;
    }

    // --- 5. Event Listeners (Ligando os Botões) ---
    btnPreferencial.addEventListener('click', () => gerarSenha('preferencial'));
    btnExame.addEventListener('click', () => gerarSenha('exame'));
    btnNormal.addEventListener('click', () => gerarSenha('normal'));

    btnChamarProximo.addEventListener('click', chamarProximo);

    // Placeholder para o agendamento virtual
    document.getElementById('btnAgendarVirtual').addEventListener('click', () => {
        alert('O agendamento virtual será aberto em uma nova janela.');
        // Aqui você poderia abrir um link: window.open('https://sua-url-de-agendamento.com', '_blank');
    });

    // --- 6. Inicialização ---
    function init() {
        iniciarRelogio();
        atualizarDisplaysFilas();
        atualizarDisplayUltimasSenhas();
        atualizarRelatorios();
        console.log('Sistema de Fila da Clínica iniciado.');
    }

    init(); // Inicia a aplicação

});
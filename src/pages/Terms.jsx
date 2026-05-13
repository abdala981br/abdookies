import React from 'react';

export const Terms = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 p-8 md:p-12 rounded-3xl shadow-xl">
        <h1 className="text-3xl font-black text-gray-800 dark:text-white mb-6">Termos de Uso & Privacidade</h1>
        <p className="text-gray-500 mb-8 italic">Última atualização: Maio de 2026 (Fase Beta)</p>

        <div className="space-y-6 text-gray-700 dark:text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-brand-dark mb-2">1. A Fase Beta</h2>
            <p>O nosso sistema de loja online encontra-se atualmente em fase de testes (BETA). Isso significa que, embora preparemos os melhores cookies, a nossa plataforma ainda pode apresentar instabilidades ou falhas temporárias na comunicação. Ao utilizar a loja, você concorda e compreende esta condição.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-brand-dark mb-2">2. Coleta de Dados e LGPD</h2>
            <p>Os dados que solicitamos (Nome, Telefone e preferências de consumo) são utilizados estritamente para o preparo, entrega e comunicação do seu pedido. Ocasionalmente, analisaremos os sabores que você mais ama para te enviar promoções exclusivas.</p>
            <p className="mt-2">Não vendemos, trocamos ou repassamos seus dados a terceiros de nenhuma forma. Eles ficam seguros e criptografados nos servidores do Google.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-brand-dark mb-2">3. O Compromisso do Carrinho</h2>
            <p>Os pedidos feitos através desta plataforma funcionam como uma intenção de reserva. A confirmação efetiva da compra e os métodos de pagamento serão tratados diretamente conosco via WhatsApp após o fechamento do carrinho. O nosso estoque é dinâmico e o atendimento é humano.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-brand-dark mb-2">4. Uso de Imagens e Feedbacks</h2>
            <p>A Caixa de Sugestões do nosso Mural é um espaço livre. Ao enviar um feedback e marcar a caixinha "Pode publicar?", você nos autoriza a utilizar as suas palavras e o seu primeiro nome/apelido nas nossas redes sociais (Instagram) e campanhas de marketing para espalhar a palavra sobre as nossas doçuras.</p>
          </section>
        </div>

        <div className="mt-12 pt-6 border-t border-gray-200 dark:border-gray-700">
          <button onClick={() => window.history.back()} className="text-brand-dark font-bold hover:underline">
            ← Voltar para a Loja
          </button>
        </div>
      </div>
    </div>
  );
};

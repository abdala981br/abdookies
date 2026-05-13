import React from 'react';
import { AlertOctagon, MessageCircle, Mail } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorDetails: '' };
  }

  static getDerivedStateFromError(error) {
    // Atualiza o state para que a próxima renderização mostre a UI alternativa.
    return { hasError: true, errorDetails: error.toString() };
  }

  componentDidCatch(error, errorInfo) {
    // Você também pode registrar o erro em um serviço de relatórios de erros aqui
    console.error("Erro capturado pela Boundary:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const storePhone = "11952210115";
      const errorMsg = `Oi Abdookies! Encontrei um bug na loja. A mensagem de erro foi: \n\n_${this.state.errorDetails}_ \n\nMe ajuda?`;
      const zapLink = `https://wa.me/55${storePhone}?text=${encodeURIComponent(errorMsg)}`;

      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full p-8 rounded-3xl shadow-2xl flex flex-col items-center text-center border-t-8 border-red-500">
            <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-6">
              <AlertOctagon size={40} />
            </div>
            
            <h1 className="text-3xl font-black text-gray-800 mb-2">Ops! A fornada queimou.</h1>
            <p className="text-gray-500 mb-8">
              Encontramos uma formiguinha (bug) no sistema que impediu essa página de carregar. Como estamos em Fase Beta, isso nos ajuda a melhorar!
            </p>

            <div className="w-full flex flex-col gap-3">
              <a href={zapLink} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-xl transition-all shadow-md">
                <MessageCircle size={20} /> Reportar erro pelo WhatsApp
              </a>
              <a href="mailto:o.abdookie@gmail.com" className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 rounded-xl transition-all">
                <Mail size={20} /> Enviar um e-mail
              </a>
              <button onClick={() => window.location.href = '/'} className="mt-4 text-sm text-brand-dark font-bold hover:underline">
                Voltar para a página inicial
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children; 
  }
}

import { Component } from "react";

import PaginaErro from "./PaginaErro";

/**
 * Pega erros de tela (como um componente quebrando) e mostra a página
 * de erro no lugar da tela branca.
 * resetKey: quando muda (ex.: o usuário trocou de aba), o erro é limpo.
 * tela: ocupa a tela inteira (usado no topo do app).
 */
export default class ErrorBoundary extends Component {
  state = { erro: null };

  static getDerivedStateFromError(erro) {
    return { erro };
  }

  componentDidCatch(erro, info) {
    console.error(erro, info?.componentStack);
  }

  componentDidUpdate(anterior) {
    if (this.state.erro && anterior.resetKey !== this.props.resetKey) {
      this.setState({ erro: null });
    }
  }

  render() {
    if (!this.state.erro) {
      return this.props.children;
    }

    const { tela, onInicio } = this.props;

    return (
      <PaginaErro
        tipo="erro"
        tela={tela}
        detalhe={String(this.state.erro?.message ?? this.state.erro)}
        onTentar={
          tela
            ? () => window.location.reload()
            : () => this.setState({ erro: null })
        }
        onInicio={
          onInicio
            ? () => {
                this.setState({ erro: null });
                onInicio();
              }
            : undefined
        }
      />
    );
  }
}

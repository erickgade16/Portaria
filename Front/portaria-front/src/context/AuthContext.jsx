import { createContext, useContext, useState } from "react";

import { PERFIL_TEXTO } from "../utils/perfis";

const AuthContext = createContext(null);

// A sessão fica no sessionStorage: some quando a aba ou o navegador
// é fechado, então toda vez que o app é aberto começa pelo login.
// (Atualizar a página com F5 mantém o usuário logado.)
const armazenamento = sessionStorage;

// Remove a sessão antiga que ficava salva no localStorage.
localStorage.removeItem("token");
localStorage.removeItem("usuario");

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const usuarioSalvo = armazenamento.getItem("usuario");

    if (
      !usuarioSalvo ||
      usuarioSalvo === "undefined" ||
      usuarioSalvo === "null"
    ) {
      return null;
    }

    try {
      return JSON.parse(usuarioSalvo);
    } catch {
      armazenamento.removeItem("usuario");
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    const tokenSalvo = armazenamento.getItem("token");

    if (
      !tokenSalvo ||
      tokenSalvo === "undefined" ||
      tokenSalvo === "null"
    ) {
      return null;
    }

    return tokenSalvo;
  });

  function login(tokenRecebido, usuarioRecebido) {
    const usuarioNormalizado = {
      ...usuarioRecebido,
      perfil: usuarioRecebido?.perfil ?? null,
    };

    armazenamento.setItem("token", tokenRecebido);

    armazenamento.setItem(
      "usuario",
      JSON.stringify(usuarioNormalizado)
    );

    setToken(tokenRecebido);
    setUsuario(usuarioNormalizado);
  }

  // Atualiza o que o app mostra do usuário (ex.: nome no menu) depois
  // de ele editar o próprio perfil.
  function atualizarUsuario(parcial) {
    setUsuario((atual) => {
      const novo = { ...atual, ...parcial };

      armazenamento.setItem("usuario", JSON.stringify(novo));

      return novo;
    });
  }

  function logout() {
    armazenamento.removeItem("token");
    armazenamento.removeItem("usuario");

    setToken(null);
    setUsuario(null);
  }

  const perfil = usuario?.perfil ?? null;

  return (
    <AuthContext.Provider
      value={{
        autenticado: Boolean(token && usuario),
        token,
        usuario,
        perfil,
        isSuperAdmin: perfil === PERFIL_TEXTO.SUPER_ADMIN,
        isAdministrador: perfil === PERFIL_TEXTO.ADMINISTRADOR,
        isPorteiro: perfil === PERFIL_TEXTO.PORTEIRO,
        login,
        atualizarUsuario,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

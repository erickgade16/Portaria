import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const usuarioSalvo = localStorage.getItem("usuario");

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
      localStorage.removeItem("usuario");
      return null;
    }
  });

  const [token, setToken] = useState(() => {
    const tokenSalvo = localStorage.getItem("token");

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

    localStorage.setItem("token", tokenRecebido);

    localStorage.setItem(
      "usuario",
      JSON.stringify(usuarioNormalizado)
    );

    setToken(tokenRecebido);
    setUsuario(usuarioNormalizado);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");

    setToken(null);
    setUsuario(null);
  }

  const isSuperAdmin =
    usuario?.perfil === "SuperAdmin";

  return (
    <AuthContext.Provider
      value={{
        autenticado: Boolean(token),
        token,
        usuario,
        isSuperAdmin,
        login,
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
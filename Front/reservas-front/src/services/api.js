const API_URL = "https://localhost:7232/api";


function obterHeaders() {
  const token = localStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    ...(token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {}),
  };
}


async function obterJson(response) {
  const texto = await response.text();

  if (!texto) {
    return null;
  }

  return JSON.parse(texto);
}


async function tratarErroResponse(response, mensagemPadrao) {
  const texto = await response.text();

  if (!texto) {
    throw new Error(mensagemPadrao);
  }

  try {
    const erro = JSON.parse(texto);

    if (erro?.errors) {
      const mensagens = Object.values(erro.errors).flat();

      if (mensagens.length > 0) {
        throw new Error(mensagens[0]);
      }
    }

    if (typeof erro === "string") {
      throw new Error(erro);
    }

    if (erro?.message) {
      throw new Error(erro.message);
    }

    if (erro?.title) {
      throw new Error(erro.title);
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(texto);
    }

    throw error;
  }

  throw new Error(mensagemPadrao);
}

export async function fazerLogin(email, senha) {
  const response = await fetch(`${API_URL}/Auth/login`, {
    method: "POST",
    headers: obterHeaders(),
    body: JSON.stringify({
      email,
      senha,
    }),
  });

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "E-mail ou senha inválidos."
    );
  }

  return obterJson(response);
}

export async function criarUsuario(usuario) {
  const response = await fetch(`${API_URL}/Usuarios`, {
    method: "POST",
    headers: obterHeaders(),
    body: JSON.stringify({
      nome: usuario.nome,
      email: usuario.email || null,
      whatsApp: usuario.whatsApp || null,
      ativo: true,
      perfil: 0,
    }),
  });

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível criar o usuário."
    );
  }

  return obterJson(response);
}

export async function buscarUsuarios() {
  const response = await fetch(`${API_URL}/Usuarios`, {
    headers: obterHeaders(),
  });

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar os usuários."
    );
  }

  return obterJson(response);
}

export async function buscarUsuarioPorId(id) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}`,
    {
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar o usuário."
    );
  }

  return obterJson(response);
}

export async function editarUsuario(id, usuario) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}`,
    {
      method: "PUT",
      headers: obterHeaders(),
      body: JSON.stringify({
        nome: usuario.nome,
        email: usuario.email || null,
        whatsApp: usuario.whatsApp || null,
        ativo: usuario.ativo,
        perfil: Number(usuario.perfil),
      }),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível editar o usuário."
    );
  }

  return true;
}

export async function alterarPerfilUsuario(id, perfil) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}`,
    {
      method: "PUT",
      headers: obterHeaders(),
      body: JSON.stringify({
        perfil: Number(perfil),
      }),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível alterar o perfil do usuário."
    );
  }

  return true;
}


export async function alterarStatusUsuario(id) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}/status`,
    {
      method: "PATCH",
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível alterar o status do usuário."
    );
  }

  return obterJson(response);
}


export async function buscarAdministradores() {
  const response = await fetch(
    `${API_URL}/Usuarios?perfil=2`,
    {
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar os administradores."
    );
  }

  return obterJson(response);
}


export async function buscarAdministradorPorId(id) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}`,
    {
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar o administrador."
    );
  }

  return obterJson(response);
}

export async function criarAdministrador(administrador) {
  const response = await fetch(
    `${API_URL}/Usuarios`,
    {
      method: "POST",
      headers: obterHeaders(),
      body: JSON.stringify({
        nome: administrador.nome,
        email: administrador.email || null,
        whatsApp: administrador.whatsApp || null,
        ativo: true,
        perfil: 2,
      }),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível criar o administrador."
    );
  }

  return obterJson(response);
}

export async function editarAdministrador(
  id,
  administrador
) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}`,
    {
      method: "PUT",
      headers: obterHeaders(),
      body: JSON.stringify({
        nome: administrador.nome,
        email: administrador.email || null,
        whatsApp: administrador.whatsApp || null,
        ativo: administrador.ativo,
        perfil: 2,
      }),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível editar o administrador."
    );
  }

  return true;
}

export async function alterarStatusAdministrador(id) {
  const response = await fetch(
    `${API_URL}/Usuarios/${id}/status`,
    {
      method: "PATCH",
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível alterar o status do administrador."
    );
  }

  return obterJson(response);
}

export async function buscarCondominios() {
  const response = await fetch(
    `${API_URL}/Condominios`,
    {
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar os condomínios."
    );
  }

  return obterJson(response);
}

export async function buscarCondominio(id) {
  const response = await fetch(
    `${API_URL}/Condominios/${id}`,
    {
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível buscar o condomínio."
    );
  }

  return obterJson(response);
}

export async function criarCondominio(condominio) {
  const response = await fetch(
    `${API_URL}/Condominios`,
    {
      method: "POST",
      headers: obterHeaders(),
      body: JSON.stringify(condominio),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível criar o condomínio."
    );
  }

  return obterJson(response);
}

export async function editarCondominio(
  id,
  condominio
) {
  const response = await fetch(
    `${API_URL}/Condominios/${id}`,
    {
      method: "PUT",
      headers: obterHeaders(),
      body: JSON.stringify(condominio),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível editar o condomínio."
    );
  }

  return obterJson(response);
}

export async function alterarStatusCondominio(id) {
  const response = await fetch(
    `${API_URL}/Condominios/${id}/status`,
    {
      method: "PATCH",
      headers: obterHeaders(),
    }
  );

  if (!response.ok) {
    await tratarErroResponse(
      response,
      "Não foi possível alterar o status do condomínio."
    );
  }

  return true;
}
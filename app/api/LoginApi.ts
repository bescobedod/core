const BASIC_URL = process.env.NEXT_PUBLIC_API_URL;

export async function validateLogin(email: string) {
  const response = await fetch(`${BASIC_URL}/validateLogin/${email}`, {
    method: 'POST',
    headers: {"Content-Type": "application/json"}
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.details || errorData.error || "Error desconocido en el servidor");
  }

  const data = await response.json();

  if (data.ok) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("nombre", data.user.first_name + ' ' + data.user.first_last_name);
    localStorage.setItem("login_method", "internal");
    localStorage.setItem("puesto", data.user.puesto_trabajo);
    // Correo para el menú de cuenta: el corporativo o, si no hay, el de Microsoft.
    localStorage.setItem("email", data.user.email_office ?? email);
  if(data.user.email_office === null ) {
    localStorage.setItem("email_office", "0");
  } else {
    localStorage.setItem("email_office", "1");
  }
  }

  return data;
}

// "¿Olvidaste tu contraseña?": código y DPI deben ir ya limpios; fecha en yyyy-mm-dd.
export async function olvidePassword(cod_empleado: string, dpi: string, fecha_nacimiento: string, newPassword: string) {
  const response = await fetch(`${BASIC_URL}/olvidePassword`, {
    method: 'POST',
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ cod_empleado, dpi, fecha_nacimiento, newPassword })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || data.details || "Error al restablecer la contraseña");
  }

  return data;
}

export async function login(identifier: string, password: string) {
  const response = await fetch(`${BASIC_URL}/login`, {
    method: 'POST',
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ identifier, password })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.details || errorData.error || "Error desconocido en el servidor");
  }

  const data = await response.json();

  localStorage.setItem("token", data.token);
  localStorage.setItem("nombre", data.user.first_name + ' ' + data.user.first_last_name);
  localStorage.setItem("login_method", "internal");
  localStorage.setItem("puesto", data.user.puesto_trabajo);
  localStorage.setItem("email", data.user.email_office ?? "");
  if(data.user.email_office === null ) {
    localStorage.setItem("email_office", "0");
  } else {
    localStorage.setItem("email_office", "1");
  }

  return data;
}
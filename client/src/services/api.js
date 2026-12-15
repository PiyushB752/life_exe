const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const request = async (endpoint, options = {}) => {
  let response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, options);
  } catch {
    throw new Error(
      "Unable to connect to the server. Make sure the backend is running."
    );
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export const createCharacter = async (characterData) => {
  const data = await request("/characters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(characterData),
  });

  return data.character;
};

export const getCharacters = async () => {
  const data = await request("/characters");
  return data.characters;
};

export const getCharacterById = async (id) => {
  const data = await request(`/characters/${id}`);
  return data.character;
};

export const generateLifeEvent = async (characterId) => {
  const data = await request(`/characters/${characterId}/events`, {
    method: "POST",
  });

  return data.event;
};

export const chooseLifeEvent = async (
  characterId,
  eventId,
  choiceIndex
) => {
  return request(
    `/characters/${characterId}/events/${eventId}/choose`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choiceIndex }),
    }
  );
};

export const runAutopilot = async (characterId, eventId) => {
  return request(
    `/characters/${characterId}/events/${eventId}/autopilot`,
    {
      method: "POST",
    }
  );
};

export const advanceCharacterAge = async (characterId) => {
  return request(`/characters/${characterId}/advance-age`, {
    method: "POST",
  });
};

export const getCharacterMemories = async (characterId) => {
  const data = await request(`/characters/${characterId}/memories`);
  return data.memories;
};

export const endCharacterLife = async (characterId) => {
  return request(`/biography/${characterId}/end-life`, {
    method: "POST",
  });
};
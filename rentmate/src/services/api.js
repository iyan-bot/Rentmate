
const API_URL = "http://localhost:5000/api";

export const getEquipment = async () => {
  const response = await fetch(`${API_URL}/equipment`);

  if (!response.ok) {
    throw new Error("Failed to fetch equipment");
  }

  return response.json();
};

export const addEquipment = async (equipment) => {
  const response = await fetch(`${API_URL}/equipment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(equipment)
  });

  if (!response.ok) {
    throw new Error("Failed to add equipment");
  }

  return response.json();
};

export const deleteEquipment = async (id) => {
  const response = await fetch(`${API_URL}/equipment/${id}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    throw new Error("Failed to delete equipment");
  }

  return response.json();
};

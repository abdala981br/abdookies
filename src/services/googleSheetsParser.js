// Puxa o CSV publicado do Google Sheets e converte em Array de Objetos
export const fetchIngredientsFromSheets = async (csvUrl) => {
  try {
    const response = await fetch(csvUrl);
    const csvText = await response.text();
    
    // Divide por linhas e colunas (parser básico de CSV)
    const rows = csvText.split('\n').map(row => row.split(','));
    const headers = rows[0].map(h => h.trim().toLowerCase());
    
    const ingredients = rows.slice(1).map(row => {
      let obj = {};
      row.forEach((val, index) => {
        if(headers[index]) obj[headers[index]] = val.trim();
      });
      return obj;
    }).filter(ing => ing.nome); // Remove linhas vazias
    
    return ingredients;
  } catch (error) {
    console.error("Erro ao puxar planilhas do Google:", error);
    throw error;
  }
};

/**
 * Calculate Levenshtein edit distance between two strings
 */
function levenshteinDistance(a, b) {
  const matrix = [];
  const str1 = a.toLowerCase();
  const str2 = b.toLowerCase();

  for (let i = 0; i <= str1.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= str2.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str1.length; i++) {
    for (let j = 1; j <= str2.length; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[str1.length][str2.length];
}

/**
 * Tokenize string into normalized lowercase word tokens
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\w\s]/gi, '')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Calculate token similarity score between 0 and 1
 */
export function calculateSimilarity(query, targetText) {
  if (!query || !targetText) return 0;
  
  const queryTokens = tokenize(query);
  const targetTokens = tokenize(targetText);

  if (queryTokens.length === 0 || targetTokens.length === 0) return 0;

  let totalMatchedScore = 0;

  for (const qToken of queryTokens) {
    let bestTokenScore = 0;
    for (const tToken of targetTokens) {
      if (qToken === tToken) {
        bestTokenScore = 1;
        break;
      }
      
      if (tToken.includes(qToken) || qToken.includes(tToken)) {
        const ratio = Math.min(qToken.length, tToken.length) / Math.max(qToken.length, tToken.length);
        bestTokenScore = Math.max(bestTokenScore, ratio * 0.85);
      } else {
        const distance = levenshteinDistance(qToken, tToken);
        const maxLen = Math.max(qToken.length, tToken.length);
        if (maxLen > 3 && distance <= 2) {
          const score = 1 - distance / maxLen;
          bestTokenScore = Math.max(bestTokenScore, score);
        }
      }
    }
    totalMatchedScore += bestTokenScore;
  }

  return totalMatchedScore / queryTokens.length;
}

/**
 * Find "Did you mean" suggestion if the exact query returns low results but has a high fuzzy match
 */
export function getDidYouMeanSuggestion(query, journalList) {
  if (!query || query.length < 3) return null;

  const normalizedQuery = query.trim().toLowerCase();
  
  // Check if query is already exact/partial match in title
  const exactMatchExists = journalList.some(j => 
    j.title.toLowerCase().includes(normalizedQuery) ||
    j.issn.toLowerCase().includes(normalizedQuery) ||
    j.publisher.toLowerCase().includes(normalizedQuery)
  );

  if (exactMatchExists) return null;

  // Find best fuzzy matching journal title
  let bestJournal = null;
  let highestScore = 0;

  for (const journal of journalList) {
    const score = calculateSimilarity(query, journal.title);
    if (score > highestScore) {
      highestScore = score;
      bestJournal = journal;
    }
  }

  // Only suggest if score is solid (>= 0.55)
  if (bestJournal && highestScore >= 0.55) {
    return {
      suggestedTitle: bestJournal.title,
      suggestedId: bestJournal.id,
      score: highestScore
    };
  }

  return null;
}

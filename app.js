// DOM Elements
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const resultsContainer = document.getElementById('results-container');
const resultsInfo = document.getElementById('results-info');
const loading = document.getElementById('loading');
const emptyState = document.getElementById('empty-state');
const quickTags = document.querySelectorAll('.tag');

// Europe PMC API endpoint
const API_BASE = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search';

// Search for articles
async function searchArticles(query) {
    // Search biology/life science articles
    // Fetch more results to find highly-cited articles
    const params = new URLSearchParams({
        query: query,
        format: 'json',
        pageSize: 100 // Get more results to find highly-cited articles
    });

    const response = await fetch(`${API_BASE}?${params}`);
    
    if (!response.ok) {
        throw new Error('Failed to fetch articles');
    }
    
    return await response.json();
}

// Format date nicely
function formatDate(dateString) {
    if (!dateString) return 'Date unknown';
    
    // Handle various date formats from the API
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
        // Try parsing YYYY-MM-DD format
        const parts = dateString.split('-');
        if (parts.length >= 1) {
            return parts[0]; // Return just the year
        }
        return dateString;
    }
    
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Truncate authors list
function formatAuthors(authorList) {
    if (!authorList || authorList.length === 0) return 'Unknown authors';
    
    const authors = authorList.map(a => a.fullName || `${a.firstName || ''} ${a.lastName || ''}`.trim());
    
    if (authors.length <= 3) {
        return authors.join(', ');
    }
    
    return `${authors.slice(0, 3).join(', ')} et al.`;
}

// Get article source badge
function getSourceBadge(source) {
    const sources = {
        'MED': 'PubMed',
        'PMC': 'PMC',
        'PPR': 'Preprint',
        'AGR': 'Agricola',
        'CBA': 'CiteXplore',
        'CTX': 'CiteXplore',
        'ETH': 'EthOs',
        'HIR': 'HIFA',
        'PAT': 'Patent',
        'NBK': 'Bookshelf'
    };
    return sources[source] || source || 'Article';
}

// Create article card HTML
function createArticleCard(article, index) {
    const {
        title,
        authorString,
        journalTitle,
        pubYear,
        firstPublicationDate,
        source,
        pmid,
        pmcid,
        doi,
        citedByCount,
        isOpenAccess,
        pubType,
        scoreBreakdown
    } = article;
    
    // Determine the best link
    let articleUrl = '#';
    if (doi) {
        articleUrl = `https://doi.org/${doi}`;
    } else if (pmcid) {
        articleUrl = `https://europepmc.org/article/PMC/${pmcid}`;
    } else if (pmid) {
        articleUrl = `https://europepmc.org/article/MED/${pmid}`;
    }
    
    // Format authors from authorString (comes as "Author1, Author2, ...")
    let displayAuthors = 'Unknown authors';
    if (authorString) {
        const authorParts = authorString.split(',').map(a => a.trim());
        if (authorParts.length <= 3) {
            displayAuthors = authorString;
        } else {
            displayAuthors = `${authorParts.slice(0, 3).join(', ')} et al.`;
        }
    }
    
    // Format date
    const displayDate = formatDate(firstPublicationDate || pubYear);
    
    // Format pub type as tags
    const pubTypes = pubType ? pubType.split(';').map(t => t.trim()).filter(t => t).slice(0, 3) : [];
    
    // Create card HTML
    return `
        <a href="${articleUrl}" target="_blank" rel="noopener noreferrer" class="article-card" style="animation-delay: ${index * 0.05}s">
            <div class="article-header">
                <h2 class="article-title">${title || 'Untitled'}</h2>
                <div class="article-badges">
                    ${isOpenAccess === 'Y' ? '<span class="article-badge open-access">Open Access</span>' : ''}
                    <span class="article-badge">${getSourceBadge(source)}</span>
                </div>
            </div>
            
            <div class="article-meta">
                <div class="meta-item authors">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="2"/>
                        <path d="M4 20C4 17 8 14 12 14C16 14 20 17 20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    <span>${displayAuthors}</span>
                </div>
                
                <div class="meta-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/>
                        <path d="M3 10H21" stroke="currentColor" stroke-width="2"/>
                        <path d="M8 2V6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        <path d="M16 2V6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    </svg>
                    <span>${displayDate}</span>
                </div>
                
                ${journalTitle ? `
                <div class="meta-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4 4H20V20H4V4Z" stroke="currentColor" stroke-width="2"/>
                        <path d="M4 9H20" stroke="currentColor" stroke-width="2"/>
                        <path d="M9 9V20" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    <span>${journalTitle}</span>
                </div>
                ` : ''}
                
                ${citedByCount > 0 ? `
                <div class="meta-item">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 3L14 9H20L15 13L17 19L12 15L7 19L9 13L4 9H10L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                    </svg>
                    <span>${citedByCount} citations</span>
                </div>
                ` : ''}
            </div>
            
            ${pubTypes.length > 0 ? `
            <div class="article-footer">
                ${pubTypes.map(pt => `<span class="keyword-tag">${pt}</span>`).join('')}
            </div>
            ` : ''}
            
            ${scoreBreakdown ? `
            <div class="score-breakdown">
                <div class="score-item">
                    <span class="score-label">Relevance:</span>
                    <span class="score-value">${scoreBreakdown.relevanceScore}</span>
                </div>
                <div class="score-item">
                    <span class="score-label">Citations:</span>
                    <span class="score-value">${scoreBreakdown.citationScore}</span>
                </div>
                <div class="score-item total">
                    <span class="score-label">Total Score:</span>
                    <span class="score-value">${scoreBreakdown.totalScore}</span>
                </div>
            </div>
            ` : ''}
        </a>
    `;
}

// Show loading state
function showLoading() {
    loading.classList.remove('hidden');
    emptyState.classList.add('hidden');
    resultsContainer.innerHTML = '';
    resultsInfo.innerHTML = '';
}

// Hide loading state
function hideLoading() {
    loading.classList.add('hidden');
}

// Calculate relevance score for an article
// PRIMARY: Relevance to query, SECONDARY: Citations, TERTIARY: Recency
// Returns object with breakdown of scores
function calculateRelevanceScore(article, query) {
    let relevanceScore = 0;
    let citationScore = 0;
    let recencyScore = 0;
    let otherScore = 0;
    
    const queryLower = query.toLowerCase();
    const queryTerms = queryLower.split(/\s+/).filter(t => t.length > 2);
    
    const title = (article.title || '').toLowerCase();
    const abstract = (article.abstractText || '').toLowerCase();
    const fullText = title + ' ' + abstract;
    
    // PRIMARY FACTOR: Relevance to query (most important)
    // Exact phrase matches get highest priority
    if (title.includes(queryLower)) relevanceScore += 30; // Exact phrase match in title
    
    queryTerms.forEach(term => {
        if (title.includes(term)) {
            relevanceScore += 15; // Each matching term in title
            // Multiple matches in title = more relevant
            const titleMatches = (title.match(new RegExp(term, 'g')) || []).length;
            if (titleMatches > 1) relevanceScore += 8;
        }
        if (abstract.includes(term)) relevanceScore += 5; // Abstract matches
    });
    
    // AI/ML keywords that indicate computational/AI methods
    const aiKeywords = ['machine learning', 'deep learning', 'neural network', 'artificial intelligence', 
                       'ai', 'ml', 'algorithm', 'computational', 'prediction', 'model', 'transformer',
                       'cnn', 'rnn', 'svm', 'random forest', 'clustering', 'classification'];
    
    // Check if article mentions AI/ML methods (important for "AI in Biology" theme)
    const hasAIMention = aiKeywords.some(keyword => fullText.includes(keyword));
    if (hasAIMention) relevanceScore += 10;
    
    // SECONDARY FACTOR: Citation count (high citations = high impact)
    const citations = parseInt(article.citedByCount || 0);
    if (citations >= 100) citationScore = 25; // Highly cited
    else if (citations >= 50) citationScore = 15;
    else if (citations >= 20) citationScore = 10;
    else if (citations >= 10) citationScore = 6;
    else if (citations >= 5) citationScore = 3;
    else if (citations > 0) citationScore = 1;
    
    // TERTIARY FACTOR: Recency
    const currentYear = new Date().getFullYear();
    const pubYear = parseInt(article.pubYear || article.firstPublicationDate?.substring(0, 4) || currentYear);
    if (pubYear >= currentYear - 1) recencyScore = 4; // Very recent
    else if (pubYear >= currentYear - 3) recencyScore = 2; // Recent
    else if (pubYear >= currentYear - 5) recencyScore = 1; // Somewhat recent
    
    // Other bonuses (smaller impact)
    if (article.isOpenAccess === 'Y') otherScore += 3;
    
    if (article.pubType && article.pubType.toLowerCase().includes('review')) {
        otherScore += 4; // Reviews are comprehensive
    }
    
    // Preprints might be very recent but less established
    if (article.source === 'PPR') otherScore -= 1;
    
    const totalScore = relevanceScore + citationScore + recencyScore + otherScore;
    
    return {
        relevanceScore: Math.max(relevanceScore, 0),
        citationScore: Math.max(citationScore, 0),
        recencyScore: Math.max(recencyScore, 0),
        otherScore: Math.max(otherScore, 0),
        totalScore: Math.max(totalScore, 0),
        citations: citations
    };
}

// Show results
function showResults(data, query) {
    hideLoading();
    
    let results = data.resultList?.result || [];
    const totalHits = data.hitCount || 0;
    
    if (results.length === 0) {
        resultsContainer.innerHTML = `
            <div class="no-results">
                <h3>No articles found</h3>
                <p>Try adjusting your search terms or exploring one of our suggested topics above.</p>
            </div>
        `;
        resultsInfo.innerHTML = '';
        return;
    }
    
    // Rank articles by relevance score (with breakdowns)
    results = results.map(article => {
        const scoreBreakdown = calculateRelevanceScore(article, query);
        return {
            ...article,
            scoreBreakdown: scoreBreakdown,
            relevanceScore: scoreBreakdown.totalScore
        };
    }).sort((a, b) => b.relevanceScore - a.relevanceScore);
    
    // Take top 25 most relevant
    const topResults = results.slice(0, 25);
    
    // Update results info
    resultsInfo.innerHTML = `
        Found <strong>${totalHits.toLocaleString()}</strong> articles for "<strong>${query}</strong>"
        ${totalHits > 25 ? ' (showing top 25 ranked by relevance, citations, and recency)' : ''}
    `;
    
    // Render article cards
    resultsContainer.innerHTML = topResults.map((article, index) => createArticleCard(article, index)).join('');
}

// Show error
function showError(message) {
    hideLoading();
    resultsContainer.innerHTML = `
        <div class="no-results">
            <h3>Something went wrong</h3>
            <p>${message}</p>
        </div>
    `;
}

// Handle search
async function handleSearch(query) {
    if (!query.trim()) return;
    
    showLoading();
    
    try {
        const data = await searchArticles(query);
        showResults(data, query);
    } catch (error) {
        console.error('Search error:', error);
        showError('Failed to fetch articles. Please check your connection and try again.');
    }
}

// Event Listeners
searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSearch(searchInput.value);
});

// Quick tag clicks
quickTags.forEach(tag => {
    tag.addEventListener('click', () => {
        const query = tag.dataset.query;
        searchInput.value = query;
        handleSearch(query);
    });
});

// Focus search input on page load
window.addEventListener('load', () => {
    searchInput.focus();
});


// URL del backend
// Local:
const BACKEND_URL = 'https://server-futbol-5j1y.onrender.com';

// Cuando lo subas a Render, cambiás por ejemplo:
// const BACKEND_URL = 'https://tu-backend.onrender.com';

const WORLD_TOURNAMENTS = {
    'mundial_futbol': { id: 1, name: 'Mundial FIFA 2026' }
};

const ARGENTINE_LEAGUES = {
    'primera_division': { id: 128, name: 'Primera División' },
    'primera_b': { id: 131, name: 'Primera B' },
    'copa_argentina': { id: 130, name: 'Copa Argentina' }
};

const EUROPEAN_LEAGUES = {
    'premier_league': { id: 39, name: 'Premier League' },
    'laliga': { id: 140, name: 'La Liga' },
    'seriea': { id: 135, name: 'Serie A' },
    'bundesliga': { id: 78, name: 'Bundesliga' },
    'ligue1': { id: 61, name: 'Ligue 1' }
};

const EUROPEAN_CUPS = {
    'champions_league': { id: 2, name: 'UEFA Champions League' },
    'copa_rey': { id: 143, name: 'Copa del Rey' },
    'fa_cup': { id: 45, name: 'FA Cup' },
    'copa_italia': { id: 137, name: 'Copa Italia' },
    'dfb_pokal': { id: 81, name: 'DFB Pokal' },
    'coupe_france': { id: 66, name: 'Copa de Francia' }
};

const SOUTH_AMERICAN_CUPS = {
    'copa_libertadores': { id: 13, name: 'Copa Libertadores' },
    'copa_sudamericana': { id: 11, name: 'Copa Sudamericana' }
};

const WORLD_CUPS = {
    'mundial_clubes': { id: 15, name: 'Mundial de Clubes FIFA' }
};

function formatDate(dateString) {
    const options = {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    };

    return new Date(dateString).toLocaleDateString('es-ES', options);
}

function createMatchCard(match) {
    return `
        <div class="match-card">
            <div class="match-header">
                <span class="league-name">${match.league.name}</span>
                <span class="match-date">${formatDate(match.fixture.date)}</span>
            </div>

            <div class="match-teams">
                <div class="team">
                    <img src="${match.teams.home.logo}" alt="${match.teams.home.name}">
                    <span>${match.teams.home.name}</span>
                </div>

                <div class="match-score">
                    ${match.goals.home ?? 0} - ${match.goals.away ?? 0}
                </div>

                <div class="team">
                    <span>${match.teams.away.name}</span>
                    <img src="${match.teams.away.logo}" alt="${match.teams.away.name}">
                </div>
            </div>

            <div class="match-info">
                <span>${match.fixture.venue.name ?? 'Estadio no informado'}</span>
            </div>
        </div>
    `;
}

async function getMatches(leagueId) {
    try {
        const currentSeason = new Date().getFullYear();
        const previousSeason = currentSeason - 1;

        console.log(`Consultando backend temporadas ${currentSeason} y ${previousSeason}`);

        const [currentSeasonResponse, previousSeasonResponse] = await Promise.all([
            fetch(`${BACKEND_URL}/api/fixtures?league=${leagueId}&season=${currentSeason}`),
            fetch(`${BACKEND_URL}/api/fixtures?league=${leagueId}&season=${previousSeason}`)
        ]);

        const responses = await Promise.all([
            currentSeasonResponse.json(),
            previousSeasonResponse.json()
        ]);

        let allMatches = [];

        responses.forEach(data => {
            if (data.response && Array.isArray(data.response)) {
                allMatches = allMatches.concat(data.response);
            }
        });

        return allMatches;
    } catch (error) {
        console.error('Error al obtener partidos desde el backend:', error);
        return [];
    }
}

async function loadLeagueMatches(leagueKey, leagueData) {
    console.log('Cargando partidos para:', leagueKey, leagueData);

    const container = document.getElementById(`${leagueKey}-matches`);

    if (!container) {
        console.error(`No se encontró el contenedor para ${leagueKey}`);
        return;
    }

    container.innerHTML = '<div class="loading">Cargando partidos...</div>';

    const matches = await getMatches(leagueData.id);

    if (matches.length === 0) {
        container.innerHTML = `
            <div class="no-matches">
                <h3>No hay partidos disponibles</h3>
                <p>No se encontraron partidos para mostrar en este momento.</p>
            </div>
        `;
        return;
    }

    const currentDate = new Date();
    currentDate.setHours(23, 59, 59, 999);

    let filteredMatches = matches.filter(match => {
        const matchDate = new Date(match.fixture.date);
        return matchDate <= currentDate;
    });

    if (filteredMatches.length === 0) {
        const allMatches = matches.sort((a, b) => new Date(b.fixture.date) - new Date(a.fixture.date));

        filteredMatches = allMatches.filter(match => {
            const matchDate = new Date(match.fixture.date);
            return matchDate < currentDate;
        });
    }

    const sortedMatches = filteredMatches.sort((a, b) => new Date(b.fixture.date) - new Date(a.fixture.date));

    const matchesByMonth = {};

    sortedMatches.forEach(match => {
        const date = new Date(match.fixture.date);
        const timestamp = date.getTime();
        const monthYear = date.toLocaleString('es-ES', {
            month: 'long',
            year: 'numeric'
        });

        if (!matchesByMonth[timestamp]) {
            matchesByMonth[timestamp] = {
                label: monthYear,
                matches: []
            };
        }

        matchesByMonth[timestamp].matches.push(match);
    });

    let html = '';

    if (sortedMatches.length === 0) {
        html = `
            <div class="no-matches">
                <h3>No hay partidos disponibles</h3>
                <p>No se encontraron partidos para esta competición.</p>
            </div>
        `;
    } else {
        const sortedMonths = Object.entries(matchesByMonth)
            .sort(([timestampA], [timestampB]) => Number(timestampB) - Number(timestampA));

        sortedMonths.forEach(([_, monthData]) => {
            html += `<h3>Partidos de ${monthData.label}</h3>`;
            html += monthData.matches.map(createMatchCard).join('');
        });
    }

    container.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', () => {
    const currentPage = window.location.pathname;

    if (currentPage.includes('primera_division.html')) {
        loadLeagueMatches('primera_division', ARGENTINE_LEAGUES.primera_division);
        setInterval(() => loadLeagueMatches('primera_division', ARGENTINE_LEAGUES.primera_division), 300000);
    } else if (currentPage.includes('primera_b.html')) {
        loadLeagueMatches('primera_b', ARGENTINE_LEAGUES.primera_b);
        setInterval(() => loadLeagueMatches('primera_b', ARGENTINE_LEAGUES.primera_b), 300000);
    } else if (currentPage.includes('copa_argentina.html')) {
        loadLeagueMatches('copa_argentina', ARGENTINE_LEAGUES.copa_argentina);
        setInterval(() => loadLeagueMatches('copa_argentina', ARGENTINE_LEAGUES.copa_argentina), 300000);
    } else if (currentPage.includes('premier_league.html')) {
        loadLeagueMatches('premier_league', EUROPEAN_LEAGUES.premier_league);
        setInterval(() => loadLeagueMatches('premier_league', EUROPEAN_LEAGUES.premier_league), 300000);
    } else if (currentPage.includes('laliga.html')) {
        loadLeagueMatches('laliga', EUROPEAN_LEAGUES.laliga);
        setInterval(() => loadLeagueMatches('laliga', EUROPEAN_LEAGUES.laliga), 300000);
    } else if (currentPage.includes('seriea.html')) {
        loadLeagueMatches('seriea', EUROPEAN_LEAGUES.seriea);
        setInterval(() => loadLeagueMatches('seriea', EUROPEAN_LEAGUES.seriea), 300000);
    } else if (currentPage.includes('bundesliga.html')) {
        loadLeagueMatches('bundesliga', EUROPEAN_LEAGUES.bundesliga);
        setInterval(() => loadLeagueMatches('bundesliga', EUROPEAN_LEAGUES.bundesliga), 300000);
    } else if (currentPage.includes('ligue1.html')) {
        loadLeagueMatches('ligue1', EUROPEAN_LEAGUES.ligue1);
        setInterval(() => loadLeagueMatches('ligue1', EUROPEAN_LEAGUES.ligue1), 300000);
    } else if (currentPage.includes('champions_league.html')) {
        loadLeagueMatches('champions_league', EUROPEAN_CUPS.champions_league);
        setInterval(() => loadLeagueMatches('champions_league', EUROPEAN_CUPS.champions_league), 300000);
    } else if (currentPage.includes('copa_rey.html')) {
        loadLeagueMatches('copa_rey', EUROPEAN_CUPS.copa_rey);
        setInterval(() => loadLeagueMatches('copa_rey', EUROPEAN_CUPS.copa_rey), 300000);
    } else if (currentPage.includes('fa_cup.html')) {
        loadLeagueMatches('fa_cup', EUROPEAN_CUPS.fa_cup);
        setInterval(() => loadLeagueMatches('fa_cup', EUROPEAN_CUPS.fa_cup), 300000);
    } else if (currentPage.includes('copa_italia.html')) {
        loadLeagueMatches('copa_italia', EUROPEAN_CUPS.copa_italia);
        setInterval(() => loadLeagueMatches('copa_italia', EUROPEAN_CUPS.copa_italia), 300000);
    } else if (currentPage.includes('dfb_pokal.html')) {
        loadLeagueMatches('dfb_pokal', EUROPEAN_CUPS.dfb_pokal);
        setInterval(() => loadLeagueMatches('dfb_pokal', EUROPEAN_CUPS.dfb_pokal), 300000);
    } else if (currentPage.includes('coupe_france.html')) {
        loadLeagueMatches('coupe_france', EUROPEAN_CUPS.coupe_france);
        setInterval(() => loadLeagueMatches('coupe_france', EUROPEAN_CUPS.coupe_france), 300000);
    } else if (currentPage.includes('copa_libertadores.html')) {
        loadLeagueMatches('copa_libertadores', SOUTH_AMERICAN_CUPS.copa_libertadores);
        setInterval(() => loadLeagueMatches('copa_libertadores', SOUTH_AMERICAN_CUPS.copa_libertadores), 300000);
    } else if (currentPage.includes('copa_sudamericana.html')) {
        loadLeagueMatches('copa_sudamericana', SOUTH_AMERICAN_CUPS.copa_sudamericana);
        setInterval(() => loadLeagueMatches('copa_sudamericana', SOUTH_AMERICAN_CUPS.copa_sudamericana), 300000);
    } else if (currentPage.includes('mundialclubes.html')) {
        loadLeagueMatches('mundial_clubes', WORLD_CUPS.mundial_clubes);
        setInterval(() => loadLeagueMatches('mundial_clubes', WORLD_CUPS.mundial_clubes), 300000);
    } else if (currentPage.includes('mundial-futbol.html')) {
        loadLeagueMatches('mundial_futbol', WORLD_TOURNAMENTS.mundial_futbol);
        setInterval(() => loadLeagueMatches('mundial_futbol', WORLD_TOURNAMENTS.mundial_futbol), 300000);
    }
});
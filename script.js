const API_BASE_URL = 'https://pokeapi.co/api/v2';

// DOM 元素
const pokemonInput = document.getElementById('pokemonInput');
const searchBtn = document.getElementById('searchBtn');
const randomBtn = document.getElementById('randomBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const pokemonInfo = document.getElementById('pokemonInfo');
const pokemonList = document.getElementById('pokemonList');
const toggleShiny = document.getElementById('toggleShiny');

let currentPokemonData = null;
let isShiny = false;
let currentOffset = 0;
const limit = 20;

// 事件监听器
searchBtn.addEventListener('click', handleSearch);
randomBtn.addEventListener('click', handleRandom);
pokemonInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});
toggleShiny.addEventListener('click', toggleShinyForm);

// 搜索宝可梦
async function handleSearch() {
    const query = pokemonInput.value.trim().toLowerCase();
    if (!query) {
        showError('请输入宝可梦名称或ID');
        return;
    }

    hideError();
    showLoading();
    hidePokemonInfo();
    hidePokemonList();

    try {
        const data = await fetchPokemon(query);
        displayPokemon(data);
    } catch (err) {
        showError(`未找到宝可梦: ${query}`);
    } finally {
        hideLoading();
    }
}

// 随机宝可梦
async function handleRandom() {
    hideError();
    showLoading();
    hidePokemonInfo();
    hidePokemonList();

    try {
        // 使用已知的宝可梦ID范围（1-1025是当前可用的范围）
        // 如果API返回总数，则使用API的值
        let maxId = 1025;
        
        try {
            const listResponse = await fetch(`${API_BASE_URL}/pokemon?limit=1`);
            if (listResponse.ok) {
                const listData = await listResponse.json();
                if (listData.count && listData.count > 0) {
                    maxId = Math.min(listData.count, 1025); // 使用较小的值确保安全
                }
            }
        } catch (e) {
            // 如果获取总数失败，使用默认值
            console.warn('无法获取宝可梦总数，使用默认值1025');
        }
        
        // 生成随机ID（1 到 maxId）
        let randomId = Math.floor(Math.random() * maxId) + 1;
        let attempts = 0;
        const maxAttempts = 5;
        
        // 尝试获取随机宝可梦，如果失败则重试
        while (attempts < maxAttempts) {
            try {
                const data = await fetchPokemon(randomId);
                displayPokemon(data);
                pokemonInput.value = data.name;
                return; // 成功获取，退出函数
            } catch (err) {
                attempts++;
                if (attempts >= maxAttempts) {
                    throw new Error(`尝试 ${maxAttempts} 次后仍无法获取随机宝可梦。可能是网络问题，请稍后重试。`);
                }
                // 如果失败，尝试另一个随机ID
                randomId = Math.floor(Math.random() * maxId) + 1;
            }
        }
    } catch (err) {
        console.error('获取随机宝可梦错误:', err);
        showError(`获取随机宝可梦失败: ${err.message || '请检查网络连接或稍后重试'}`);
    } finally {
        hideLoading();
    }
}

// 获取宝可梦数据
async function fetchPokemon(query) {
    const response = await fetch(`${API_BASE_URL}/pokemon/${query}`);
    if (!response.ok) {
        throw new Error('宝可梦未找到');
    }
    return await response.json();
}

// 显示宝可梦信息
function displayPokemon(data) {
    currentPokemonData = data;
    isShiny = false;

    // 基本信息
    document.getElementById('pokemonName').textContent = 
        capitalizeFirst(data.name);
    document.getElementById('pokemonId').textContent = `#${String(data.id).padStart(3, '0')}`;
    
    // 图片
    updatePokemonImage();
    
    // 身高体重
    document.getElementById('pokemonHeight').textContent = `${(data.height / 10).toFixed(1)} m`;
    document.getElementById('pokemonWeight').textContent = `${(data.weight / 10).toFixed(1)} kg`;
    document.getElementById('pokemonBaseExp').textContent = data.base_experience || 'N/A';
    
    // 属性类型
    displayTypes(data.types);
    
    // 能力
    displayAbilities(data.abilities);
    
    // 基础属性
    displayStats(data.stats);
    
    showPokemonInfo();
}

// 更新宝可梦图片
function updatePokemonImage() {
    if (!currentPokemonData) return;
    
    const img = document.getElementById('pokemonImage');
    if (isShiny && currentPokemonData.sprites.front_shiny) {
        img.src = currentPokemonData.sprites.front_shiny;
    } else {
        img.src = currentPokemonData.sprites.front_default;
    }
    img.alt = currentPokemonData.name;
}

// 切换闪光形态
function toggleShinyForm() {
    isShiny = !isShiny;
    updatePokemonImage();
    toggleShiny.textContent = isShiny ? '切换普通形态' : '切换闪光形态';
}

// 显示属性类型
function displayTypes(types) {
    const container = document.getElementById('pokemonTypes');
    container.innerHTML = '';
    
    types.forEach(type => {
        const typeElement = document.createElement('span');
        typeElement.className = `type type-${type.type.name}`;
        typeElement.textContent = getTypeName(type.type.name);
        container.appendChild(typeElement);
    });
}

// 显示能力
function displayAbilities(abilities) {
    const container = document.getElementById('pokemonAbilities');
    container.innerHTML = '';
    
    abilities.forEach(ability => {
        const abilityElement = document.createElement('div');
        abilityElement.className = 'ability-item';
        
        const name = document.createElement('span');
        name.className = 'ability-name';
        name.textContent = capitalizeFirst(ability.ability.name);
        
        if (ability.is_hidden) {
            const hidden = document.createElement('span');
            hidden.className = 'ability-hidden';
            hidden.textContent = '(隐藏特性)';
            abilityElement.appendChild(name);
            abilityElement.appendChild(hidden);
        } else {
            abilityElement.appendChild(name);
        }
        
        container.appendChild(abilityElement);
    });
}

// 显示基础属性
function displayStats(stats) {
    const container = document.getElementById('pokemonStats');
    container.innerHTML = '';
    
    const statNames = {
        'hp': 'HP',
        'attack': '攻击',
        'defense': '防御',
        'special-attack': '特攻',
        'special-defense': '特防',
        'speed': '速度'
    };
    
    stats.forEach(stat => {
        const statElement = document.createElement('div');
        statElement.className = 'stat-item';
        
        const label = document.createElement('span');
        label.className = 'stat-label';
        label.textContent = statNames[stat.stat.name] || stat.stat.name;
        
        const value = document.createElement('span');
        value.className = 'stat-value';
        value.textContent = stat.base_stat;
        
        const bar = document.createElement('div');
        bar.className = 'stat-bar';
        const barFill = document.createElement('div');
        barFill.className = 'stat-bar-fill';
        barFill.style.width = `${(stat.base_stat / 255) * 100}%`;
        bar.appendChild(barFill);
        
        statElement.appendChild(label);
        statElement.appendChild(value);
        statElement.appendChild(bar);
        
        container.appendChild(statElement);
    });
}

// 工具函数
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getTypeName(type) {
    const typeNames = {
        'normal': '一般',
        'fire': '火',
        'water': '水',
        'electric': '电',
        'grass': '草',
        'ice': '冰',
        'fighting': '格斗',
        'poison': '毒',
        'ground': '地面',
        'flying': '飞行',
        'psychic': '超能力',
        'bug': '虫',
        'rock': '岩石',
        'ghost': '幽灵',
        'dragon': '龙',
        'dark': '恶',
        'steel': '钢',
        'fairy': '妖精'
    };
    return typeNames[type] || type;
}

// UI 控制函数
function showLoading() {
    loading.classList.remove('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    error.textContent = message;
    error.classList.remove('hidden');
}

function hideError() {
    error.classList.add('hidden');
}

function showPokemonInfo() {
    pokemonInfo.classList.remove('hidden');
}

function hidePokemonInfo() {
    pokemonInfo.classList.add('hidden');
}

function hidePokemonList() {
    pokemonList.classList.add('hidden');
}


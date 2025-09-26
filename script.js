const form = document.getElementById('image-form');
const modelSelect = document.getElementById('model');
const loading = document.getElementById('loading');
const imageContainer = document.getElementById('image-container');
const generatedImage = document.getElementById('generated-image');

// Fetch available models and populate the dropdown
async function fetchModels() {
    try {
        const response = await fetch('https://image.pollinations.ai/models');
        const models = await response.json();
        models.forEach(model => {
            const option = document.createElement('option');
            option.value = model;
            option.textContent = model;
            modelSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Error fetching models:', error);
    }
}

// Handle form submission
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    loading.classList.remove('hidden');
    imageContainer.classList.add('hidden');

    const prompt = encodeURIComponent(document.getElementById('prompt').value);
    const model = document.getElementById('model').value;
    const width = document.getElementById('width').value;
    const height = document.getElementById('height').value;
    const seed = document.getElementById('seed').value;

    let url = `https://image.pollinations.ai/prompt/${prompt}?model=${model}`;
    if (width) url += `&width=${width}`;
    if (height) url += `&height=${height}`;
    if (seed) url += `&seed=${seed}`;

    try {
        const response = await fetch(url, {
            headers: {
                'Authorization': 'Bearer abcok6DiII4AOrN6'
            }
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const imageBlob = await response.blob();
        const imageUrl = URL.createObjectURL(imageBlob);
        generatedImage.src = imageUrl;
        imageContainer.classList.remove('hidden');
    } catch (error) {
        console.error('Error generating image:', error);
        alert('Error generating image. Please check the console for details.');
    } finally {
        loading.classList.add('hidden');
    }
});

// Fetch models on page load
fetchModels();

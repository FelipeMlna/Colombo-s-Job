// Select the DOM elements we are going to use
const imageUpload = document.getElementById('image-upload');
const fileNameDisplay = document.getElementById('file-name');
const previewImage = document.getElementById('preview-image');
const placeholder = document.getElementById('placeholder');
const filterButtons = document.querySelectorAll('.filter-btn');
const filterDescription = document.getElementById('filter-description');

// New Color Detector DOM elements
const detectorSection = document.getElementById('detector-section');
const colorSwatch = document.getElementById('color-swatch');
const colorNameText = document.getElementById('color-name-text');
const colorHexText = document.getElementById('color-hex-text');
const colorRgbText = document.getElementById('color-rgb-text');
const audioEnable = document.getElementById('audio-enable');

// Create a hidden canvas to read pixel data
const imgCanvas = document.createElement('canvas');
const imgContext = imgCanvas.getContext('2d', { willReadFrequently: true });

// Descriptions for each type of color blindness to inform the user
const descriptions = {
    normal: "Viewing the original colors of the image.",
    protanopia: "Protanopia: Missing red cones. Difficulty distinguishing between red and green, and reds may appear as black.",
    deuteranopia: "Deuteranopia: Missing green cones. The most common type (red-green color blindness).",
    tritanopia: "Tritanopia: Missing blue cones. Very rare. Confuse blue with green and yellow with violet."
};

// 1. Logic to handle image upload
imageUpload.addEventListener('change', function (e) {
    const file = e.target.files[0]; // Get the uploaded file

    if (file) {
        // Show the file name
        fileNameDisplay.textContent = file.name;

        // Use FileReader to read the image and display it on the screen
        const reader = new FileReader();

        reader.onload = function (event) {
            previewImage.src = event.target.result; // Assign the image data to the src
            previewImage.style.display = 'block';   // Show the image
            placeholder.style.display = 'none';     // Hide the "Upload an image" text
            
            // Show detector section
            detectorSection.style.display = 'block';
            
            // We need to wait for the image to physically load its dimensions in the DOM
            previewImage.onload = function() {
                // Setup the hidden canvas matching the original image size
                imgCanvas.width = previewImage.naturalWidth;
                imgCanvas.height = previewImage.naturalHeight;
                imgContext.drawImage(previewImage, 0, 0);
            };
        };

        reader.readAsDataURL(file); // Read as a base64 URL
    }
});

// 2. Logic to apply filters
filterButtons.forEach(button => {
    button.addEventListener('click', function () {
        // Remove the 'active' class from all buttons
        filterButtons.forEach(btn => btn.classList.remove('active'));

        // Add the 'active' class to the clicked button
        this.classList.add('active');

        // Get which filter was selected using the data-filter attribute (e.g., "protanopia")
        const filterType = this.getAttribute('data-filter');

        // Update the description shown below the buttons
        filterDescription.textContent = descriptions[filterType];

        // Remove previous filter classes from the image
        previewImage.classList.remove('filter-protanopia', 'filter-deuteranopia', 'filter-tritanopia');

        // If it's not the 'normal' filter, add the corresponding CSS class that applies the SVG filter
        if (filterType !== 'normal') {
            previewImage.classList.add(`filter-${filterType}`);
        }
    });
});

// 3. Logic for interactive info cards
const infoCards = document.querySelectorAll('.info-card');

infoCards.forEach(card => {
    card.addEventListener('click', function () {
        // Toggle the 'active-card' class to show/hide the eye image
        this.classList.toggle('active-card');
    });
});

// 4. Color Detector Logic

// Simple dictionary of basic colors for approximation
const basicColors = [
    { name: 'Red', rgb: [255, 0, 0] },
    { name: 'Dark Red', rgb: [139, 0, 0] },
    { name: 'Light Red', rgb: [255, 102, 102] },
    { name: 'Green', rgb: [0, 128, 0] },
    { name: 'Light Green', rgb: [144, 238, 144] },
    { name: 'Dark Green', rgb: [0, 100, 0] },
    { name: 'Blue', rgb: [0, 0, 255] },
    { name: 'Light Blue', rgb: [173, 216, 230] },
    { name: 'Dark Blue', rgb: [0, 0, 139] },
    { name: 'Yellow', rgb: [255, 255, 0] },
    { name: 'Light Yellow', rgb: [255, 255, 224] },
    { name: 'Orange', rgb: [255, 165, 0] },
    { name: 'Purple', rgb: [128, 0, 128] },
    { name: 'Pink', rgb: [255, 192, 203] },
    { name: 'Brown', rgb: [165, 42, 42] },
    { name: 'Black', rgb: [0, 0, 0] },
    { name: 'White', rgb: [255, 255, 255] },
    { name: 'Gray', rgb: [128, 128, 128] },
    { name: 'Cyan', rgb: [0, 255, 255] },
    { name: 'Magenta', rgb: [255, 0, 255] }
];

function rgbToHex(r, g, b) {
    return "#" + (1 << 24 | r << 16 | g << 8 | b).toString(16).slice(1).toUpperCase();
}

// Employs a simple Euclidean distance formula to find the closest color name
function getApproximateColorName(r, g, b) {
    let minDistance = Infinity;
    let closestColor = 'Unknown';
    
    for (let c of basicColors) {
        let distance = Math.sqrt(
            Math.pow(r - c.rgb[0], 2) + 
            Math.pow(g - c.rgb[1], 2) + 
            Math.pow(b - c.rgb[2], 2)
        );
        if (distance < minDistance) {
            minDistance = distance;
            closestColor = c.name;
        }
    }
    return closestColor;
}

// Audio logic (SpeechSynthesis)
let speechTimeout = null;
let lastSpokenColor = "";

// Safari and many mobile browsers require a direct user interaction (like a tap/click) 
// to "unlock" the audio engine before it can speak programmatically on hover/drag.
let audioUnlocked = false;

function unlockAudio() {
    if (!audioUnlocked) {
        const silentUtterance = new SpeechSynthesisUtterance('');
        silentUtterance.volume = 0; // Silent
        window.speechSynthesis.speak(silentUtterance);
        audioUnlocked = true;
        
        // Once unlocked, we don't need to listen for the first tap anymore
        document.removeEventListener('touchstart', unlockAudio);
        document.removeEventListener('click', unlockAudio);
    }
}
// Listen for the very first interaction on the page to unlock the audio
document.addEventListener('touchstart', unlockAudio);
document.addEventListener('click', unlockAudio);


function speakColor(colorName) {
    if (!audioEnable.checked) return;
    
    // Stop ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(colorName);
    utterance.lang = 'en-US'; 
    utterance.rate = 1.1; // Slightly faster reading
    window.speechSynthesis.speak(utterance);
}

// Function to handle both mouse and touch coordinates
function handleColorDetection(clientX, clientY) {
    if (!previewImage.naturalWidth) return; // Image not fully loaded yet

    const rect = previewImage.getBoundingClientRect();
    
    // Calculate the actual dimensions of the image due to object-fit: contain
    const containerRatio = rect.width / rect.height;
    const imageRatio = previewImage.naturalWidth / previewImage.naturalHeight;
    
    let renderWidth, renderHeight, offsetX = 0, offsetY = 0;
    
    if (imageRatio > containerRatio) { // Image is wider relative to container
        renderWidth = rect.width;
        renderHeight = rect.width / imageRatio;
        offsetY = (rect.height - renderHeight) / 2;
    } else { // Image is taller relative to container
        renderHeight = rect.height;
        renderWidth = rect.height * imageRatio;
        offsetX = (rect.width - renderWidth) / 2;
    }
    
    // Get mouse coords relative to the *rendered* image
    const mouseX = clientX - rect.left - offsetX;
    const mouseY = clientY - rect.top - offsetY;
    
    // Ensure input is hovering over the actual photo, not the empty letterbox area
    if (mouseX >= 0 && mouseX <= renderWidth && mouseY >= 0 && mouseY <= renderHeight) {
        // Map hover coords to original natural image coords
        const x = Math.floor((mouseX / renderWidth) * previewImage.naturalWidth);
        const y = Math.floor((mouseY / renderHeight) * previewImage.naturalHeight);
        
        try {
            // Get pixel data from canvas (1x1 pixel array)
            const pixelData = imgContext.getImageData(x, y, 1, 1).data;
            const r = pixelData[0];
            const g = pixelData[1];
            const b = pixelData[2];
            
            // Build values
            const hexValue = rgbToHex(r, g, b);
            const colorName = getApproximateColorName(r, g, b);
            
            // Update UI
            colorSwatch.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
            colorNameText.textContent = colorName;
            colorHexText.textContent = hexValue;
            colorRgbText.textContent = `rgb(${r}, ${g}, ${b})`;
            
            // Debounce speech: wait until input settles
            clearTimeout(speechTimeout);
            speechTimeout = setTimeout(() => {
                if (lastSpokenColor !== colorName) {
                    speakColor(colorName);
                    lastSpokenColor = colorName;
                }
            }, 600);

        } catch (error) {
            console.error("Could not read pixel data due to CORS or Canvas limitations.");
        }
    }
}

// Extract pixel color on hover (Desktop)
previewImage.addEventListener('mousemove', function(e) {
    handleColorDetection(e.clientX, e.clientY);
});

// Extract pixel color on touch (Mobile)
previewImage.addEventListener('touchmove', function(e) {
    // Prevent default scrolling behavior when dragging on the image to select color
    e.preventDefault(); 
    const touch = e.touches[0];
    handleColorDetection(touch.clientX, touch.clientY);
}, { passive: false });

previewImage.addEventListener('touchstart', function(e) {
    const touch = e.touches[0];
    handleColorDetection(touch.clientX, touch.clientY);
});

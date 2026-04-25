// 1. Initialize Lenis for Smooth Scrolling
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
});

function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// Link Lenis's scroll with GSAP's ScrollTrigger
gsap.registerPlugin(ScrollTrigger);
lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// ----------------------------------------------------
// 2. Frame-by-Frame Canvas Animation Setup
// ----------------------------------------------------
const canvas = document.getElementById("hero-lightpass");
const context = canvas.getContext("2d");

// Configuration for 150 frames starting from 001
const frameCount = 150;
const startFrame = 1;

// Set Canvas Size
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Array to hold images, pre-allocated
const images = new Array(frameCount);
const imageSeq = { frame: 0 };
let lastDrawnImage = null; 
let loadedImagesCount = 0;
let isAnimationReady = false;

// 1. Load the FIRST image to show it immediately
const firstImg = new Image();
firstImg.onload = () => {
    images[0] = firstImg;
    loadedImagesCount++;
    console.log("[Image Loader] Loaded first image: " + firstImg.src);
    
    lastDrawnImage = firstImg;
    renderLoadingProgress(); // Show the first image + loading overlay
    
    // Now load the remaining 49 images in the background
    loadRemainingImages();
};
firstImg.onerror = () => {
    console.error("[Image Loader] Failed to load first image: " + firstImg.src);
    // Try to load remaining even if first fails
    loadRemainingImages();
};
// Use exact relative path format requested
const padStartFirst = startFrame.toString().padStart(3, '0');
firstImg.src = `./assets/Nike tiger images/ezgif-frame-${padStartFirst}.jpg`;

function loadRemainingImages() {
    for (let i = 1; i < frameCount; i++) {
        const img = new Image();
        // Use string concatenation for exact relative path formatting requested
        const currentFrameNum = startFrame + i;
        const paddedNum = currentFrameNum.toString().padStart(3, '0');
        const relativePath = `./assets/Nike tiger images/ezgif-frame-${paddedNum}.jpg`;
        
        img.onload = () => {
            loadedImagesCount++;
            images[i] = img;
            console.log("[Image Loader] Loaded image " + loadedImagesCount + "/" + frameCount + ": " + img.src);
            
            // Draw loading progress screen while they load
            if (!isAnimationReady) {
                renderLoadingProgress();
            }

            // When all 150 images are loaded
            if (loadedImagesCount === frameCount) {
                console.log("[Image Loader] All 150 images fully loaded! Starting animation.");
                isAnimationReady = true;
                
                // Clear loading text and render clean first frame
                render(); 
                
                // Fade out loading screen smoothly
                gsap.to("#loading-screen", {
                    opacity: 0,
                    duration: 0.8,
                    ease: "power2.inOut",
                    onComplete: () => {
                        document.getElementById("loading-screen").style.display = "none";
                        // Initialize ScrollTrigger and other animations AFTER fade out
                        initScrollAnimations();
                    }
                });
            }
        };
        img.onerror = () => {
            console.error("[Image Loader] Failed to load image: " + img.src);
            loadedImagesCount++;
            
            // Still initialize if we hit the end count, even with errors
            if (loadedImagesCount === frameCount) {
                isAnimationReady = true;
                render();
                gsap.to("#loading-screen", {
                    opacity: 0,
                    duration: 0.8,
                    onComplete: () => {
                        document.getElementById("loading-screen").style.display = "none";
                        initScrollAnimations();
                    }
                });
            }
        };
        // Use exact relative path format requested
        img.src = relativePath;
    }
}

// Update the DOM loading overlay
function renderLoadingProgress() {
    const progress = Math.round((loadedImagesCount / frameCount) * 100);
    
    const progressBar = document.getElementById("loading-progress");
    const progressText = document.getElementById("loading-text");
    
    if (progressBar) progressBar.style.width = progress + "%";
    if (progressText) progressText.innerText = "LOADING " + progress + "%";
    
    // Continue to draw the first frame to the canvas underneath if ready
    if (lastDrawnImage) {
        scaleImage(lastDrawnImage, context);
    }
}

// Render function called by GSAP to draw frames on canvas
function render() {
    if (!isAnimationReady) return; // Prevent render if images aren't fully loaded

    // Math.round ensures we hit whole integer indexes smoothly. We also clamp to valid index ranges.
    const frameIndex = Math.max(0, Math.min(frameCount - 1, Math.round(imageSeq.frame)));
    
    // Check if the current frame is loaded and valid
    if (images[frameIndex] && images[frameIndex].complete && images[frameIndex].naturalWidth !== 0) {
        lastDrawnImage = images[frameIndex];
    }
    
    // Always draw an image, never show a black space. If the current frame isn't ready, use the last drawn one.
    if (lastDrawnImage) {
        scaleImage(lastDrawnImage, context);
    }
}

// Function to scale and center image covering the canvas (like background-size: cover)
function scaleImage(img, ctx) {
    const hRatio = canvas.width / img.width;
    const vRatio = canvas.height / img.height;
    const ratio = Math.max(hRatio, vRatio);
    const centerShift_x = (canvas.width - img.width * ratio) / 2;
    const centerShift_y = (canvas.height - img.height * ratio) / 2;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, img.width, img.height,
        centerShift_x, centerShift_y, img.width * ratio, img.height * ratio);
}

// Handle window resizing
window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    if (!isAnimationReady) {
        renderLoadingProgress();
    } else {
        render();
    }
});


// ----------------------------------------------------
// 3. GSAP Animations
// ----------------------------------------------------

function initScrollAnimations() {
    
    // Scrollytelling Sequence Timeline
    const sequenceTimeline = gsap.timeline({
        scrollTrigger: {
            trigger: ".sequence-section",
            start: "top top",
            end: "+=300%", // Reduced scroll height to 300vh as requested
            scrub: 0.5,    // Smooth interpolation scrubbing
            pin: true,
        }
    });

    // Animate the image sequence frame object
    sequenceTimeline.to(imageSeq, {
        frame: frameCount - 1,
        snap: "frame",
        ease: "none",
        onUpdate: render // Call render() every time the frame updates
    }, 0);

    // Synchronized Text Animations during the scroll sequence
    sequenceTimeline.to("#text-1", { opacity: 1, y: -50, duration: 0.1 }, 0.1)
                    .to("#text-1", { opacity: 0, y: -100, duration: 0.1 }, 0.3);
                    
    sequenceTimeline.to("#text-2", { opacity: 1, y: -50, duration: 0.1 }, 0.4)
                    .to("#text-2", { opacity: 0, y: -100, duration: 0.1 }, 0.6);
                    
    sequenceTimeline.to("#text-3", { opacity: 1, y: -50, duration: 0.1 }, 0.7)
                    .to("#text-3", { opacity: 0, y: -100, duration: 0.1 }, 0.9);

    // Initial Hero Intro Animations
    gsap.from(".navbar", { y: -50, opacity: 0, duration: 1, ease: "power3.out" });
    gsap.from(".hero-content h1", { y: 100, opacity: 0, duration: 1.5, ease: "power4.out" });
    gsap.from(".hero-content p", { y: 50, opacity: 0, duration: 1.5, delay: 0.2, ease: "power4.out" });
    gsap.from(".btn", { y: 50, opacity: 0, duration: 1.5, delay: 0.4, ease: "power4.out" });
    gsap.from(".scroll-indicator", { opacity: 0, duration: 1, delay: 1, ease: "power2.out" });

    // Features Section Reveal Animations
    gsap.utils.toArray('.feature-card').forEach((card, i) => {
        gsap.from(card, {
            scrollTrigger: {
                trigger: card,
                start: "top 85%", // Triggers when top of card is 85% down viewport
            },
            y: 80,
            opacity: 0,
            duration: 1,
            delay: i * 0.15,
            ease: "power3.out"
        });
    });
}

// ----------------------------------------------------
// 4. Mobile Navigation
// ----------------------------------------------------
const mobileMenuToggle = document.getElementById('mobile-menu');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuToggle && navLinks) {
    mobileMenuToggle.addEventListener('click', () => {
        mobileMenuToggle.classList.toggle('active');
        navLinks.classList.toggle('active');
        
        // Disable Lenis scroll when menu is open
        if (navLinks.classList.contains('active')) {
            lenis.stop();
        } else {
            lenis.start();
        }
    });

    // Close menu when clicking a link
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuToggle.classList.remove('active');
            navLinks.classList.remove('active');
            lenis.start();
        });
    });
}

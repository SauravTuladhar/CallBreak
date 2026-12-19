import { ToastContainer, toast } from 'react-hot-toast';

const TourSteps = [
  {
    id: 'welcome',
    title: 'Welcome to Callbreak!',
    content: 'Tap to start your first game.',
    targetSelector: 'start-btn',
  },
  {
    id: 'card-placement',
    title: 'Drag Cards',
    content: 'Drag cards to arrange your hand.',
    targetSelector: 'card-container',
  },
  {
    id: 'target-setup',
    title: 'Set Target',
    content: 'Click the target area to set your goal.',
    targetSelector: 'target-area',
  },
  {
    id: 'start-game',
    title: 'Start Playing',
    content: 'Tap the start button to begin.',
    targetSelector: 'start-game-btn',
  },
];

export const showTour = () => {
  // Check if tour has been completed
  if (localStorage.getItem('tourCompleted')) {
    return;
  }

  let currentStep = 0;

  const createOverlay = () => {
    const overlay = document.createElement('div');
    overlay.id = 'tour-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.backgroundColor = 'rgba(0,0,0,0.8)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = 9999;
    overlay.style.color = 'white';
    overlay.style.fontSize = '1.5rem';
    overlay.style.textAlign = 'center';
    document.body.appendChild(overlay);

    const content = document.createElement('div');
    content.style.backgroundColor = 'white';
    content.style.padding = '2rem';
    content.style.borderRadius = '8px';
    content.style.maxWidth = '400px';
    content.style.marginTop = '2rem';
    content.style.color = 'black';
    content.innerHTML = `
      <h3>${TourSteps[currentStep].title}</h3>
      <p>${TourSteps[currentStep].content}</p>
      <div style="margin-top: 1rem; display: flex; gap: 1rem;">
        <button id="tour-next" style="padding: 0.5rem 1rem; background: #007bff; color: white; border: none; border-radius: 4px;">Next</button>
        <button id="tour-skip" style="padding: 0.5rem 1rem; background: #6c757d; color: white; border: none; border-radius: 4px;">Skip</button>
      </div>
    `;
    overlay.appendChild(content);

    document.getElementById('tour-next').onclick = () => {
      currentStep++;
      if (currentStep < TourSteps.length) {
        content.innerHTML = `
          <h3>${TourSteps[currentStep].title}</h3>
          <p>${TourSteps[currentStep].content}</p>
          <div style="margin-top: 1rem; display: flex; gap: 1rem;">
            <button id="tour-next" style="padding: 0.5rem 1rem; background: #007bff; color: white; border: none; border-radius: 4px;">Next</button>
            <button id="tour-skip" style="padding: 0.5rem 1rem; background: #6c757d; color: white; border: none; border-radius: 4px;">Skip</button>
          </div>
        `;
      } else {
        overlay.remove();
        localStorage.setItem('tourCompleted', 'true');
        toast.success('Tutorial completed!');
      }
    };

    document.getElementById('tour-skip').onclick = () => {
      overlay.remove();
      localStorage.setItem('tourCompleted', 'true');
    };
  };

  createOverlay();
};
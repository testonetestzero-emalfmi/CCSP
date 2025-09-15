document.addEventListener('DOMContentLoaded', () => {
    const questionText = document.getElementById('question-text');
    const optionsContainer = document.getElementById('options-container');
    const feedbackContainer = document.getElementById('feedback-container');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const correctScoreSpan = document.getElementById('correct-score');
    const incorrectScoreSpan = document.getElementById('incorrect-score');
    const summaryContainer = document.getElementById('summary-container');
    const finalCorrectSpan = document.getElementById('final-correct');
    const finalIncorrectSpan = document.getElementById('final-incorrect');
    const restartBtn = document.getElementById('restart-btn');
    const quizContainer = document.querySelector('.quiz-container');


    let questions = [];
    let currentQuestionIndex = 0;
    let score = {
        correct: 0,
        incorrect: 0
    };
    let userAnswers = [];

    // Load state from local storage
    function loadState() {
        const savedState = localStorage.getItem('ccspQuizState');
        if (savedState) {
            const state = JSON.parse(savedState);
            currentQuestionIndex = state.currentQuestionIndex;
            score = state.score;
            userAnswers = state.userAnswers;
        }
    }

    // Save state to local storage
    function saveState() {
        const state = {
            currentQuestionIndex,
            score,
            userAnswers
        };
        localStorage.setItem('ccspQuizState', JSON.stringify(state));
    }

    // Fetch questions from JSON file
    async function fetchQuestions() {
        try {
            const response = await fetch('questions.json');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            questions = await response.json();
            loadState();
            displayQuestion();
            updateScore();
        } catch (error) {
            questionText.textContent = 'Failed to load questions.';
            console.error('Fetch error:', error);
        }
    }

    // Display the current question and options
    function displayQuestion() {
        if (currentQuestionIndex >= questions.length) {
            showSummary();
            return;
        }

        const question = questions[currentQuestionIndex];
        questionText.textContent = question.question;
        optionsContainer.innerHTML = '';
        feedbackContainer.innerHTML = '';

        question.options.forEach(option => {
            const optionElement = document.createElement('div');
            optionElement.classList.add('option');
            optionElement.textContent = option;
            optionElement.addEventListener('click', () => selectOption(optionElement, option));
            optionsContainer.appendChild(optionElement);
        });

        // Restore selected answer if it exists
        if (userAnswers[currentQuestionIndex]) {
            const selectedOptionText = userAnswers[currentQuestionIndex].answer;
            const optionElements = Array.from(optionsContainer.children);
            const selectedOptionElement = optionElements.find(el => el.textContent === selectedOptionText);
            if (selectedOptionElement) {
                selectOption(selectedOptionElement, selectedOptionText, false); // Don't re-evaluate
                showFeedback(userAnswers[currentQuestionIndex].isCorrect);
            }
        }

        updateNavigation();
    }

    // Handle option selection
    function selectOption(optionElement, selectedAnswer, evaluate = true) {
        // Clear previous selections
        Array.from(optionsContainer.children).forEach(child => {
            child.classList.remove('selected', 'correct', 'incorrect');
        });

        optionElement.classList.add('selected');

        if (evaluate) {
            const isCorrect = selectedAnswer === questions[currentQuestionIndex].answer;

            // Only update score if it's a new answer
            if (!userAnswers[currentQuestionIndex]) {
                if (isCorrect) {
                    score.correct++;
                } else {
                    score.incorrect++;
                }
            } else { // If re-answering, adjust score
                const oldAnswer = userAnswers[currentQuestionIndex];
                if (oldAnswer.isCorrect && !isCorrect) {
                    score.correct--;
                    score.incorrect++;
                } else if (!oldAnswer.isCorrect && isCorrect) {
                    score.correct++;
                    score.incorrect--;
                }
            }

            userAnswers[currentQuestionIndex] = { answer: selectedAnswer, isCorrect };
            updateScore();
            showFeedback(isCorrect);
            saveState();
        }
    }

    // Show feedback for the selected answer
    function showFeedback(isCorrect) {
        feedbackContainer.innerHTML = '';
        const feedbackElement = document.createElement('p');
        const correctOption = questions[currentQuestionIndex].answer;

        if (isCorrect) {
            feedbackElement.textContent = 'Correct!';
            feedbackElement.className = 'correct-feedback';
            const selectedElement = document.querySelector('.option.selected');
            if(selectedElement) selectedElement.classList.add('correct');

        } else {
            feedbackElement.textContent = `Incorrect. The correct answer is: ${correctOption}`;
            feedbackElement.className = 'incorrect-feedback';
            const selectedElement = document.querySelector('.option.selected');
            if(selectedElement) selectedElement.classList.add('incorrect');

            // Highlight the correct answer
            Array.from(optionsContainer.children).forEach(child => {
                if (child.textContent === correctOption) {
                    child.classList.add('correct');
                }
            });
        }
        feedbackContainer.appendChild(feedbackElement);
    }

    // Update the score display
    function updateScore() {
        correctScoreSpan.textContent = score.correct;
        incorrectScoreSpan.textContent = score.incorrect;
    }

    // Update navigation button states
    function updateNavigation() {
        prevBtn.disabled = currentQuestionIndex === 0;
        nextBtn.textContent = currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next';
    }

    // Show summary screen
    function showSummary() {
        document.getElementById('question-container').style.display = 'none';
        document.querySelector('.navigation-container').style.display = 'none';
        summaryContainer.style.display = 'block';
        finalCorrectSpan.textContent = score.correct;
        finalIncorrectSpan.textContent = score.incorrect;
        localStorage.removeItem('ccspQuizState');
    }

    // Event listeners for navigation
    prevBtn.addEventListener('click', () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;
            displayQuestion();
            saveState();
        }
    });

    nextBtn.addEventListener('click', () => {
        // Require an answer before proceeding
        if (!userAnswers[currentQuestionIndex]) {
            alert('Please select an answer before proceeding.');
            return;
        }

        if (currentQuestionIndex < questions.length) {
            currentQuestionIndex++;
            if(currentQuestionIndex < questions.length) {
                displayQuestion();
                saveState();
            } else {
                showSummary();
            }
        }
    });

    restartBtn.addEventListener('click', () => {
        currentQuestionIndex = 0;
        score = { correct: 0, incorrect: 0 };
        userAnswers = [];
        localStorage.removeItem('ccspQuizState');

        summaryContainer.style.display = 'none';
        document.getElementById('question-container').style.display = 'block';
        document.querySelector('.navigation-container').style.display = 'flex';

        updateScore();
        displayQuestion();
    });

    // Initial load
    fetchQuestions();
});

// ------ Constants & Configuration ------
const QUIZ_INDEX = {
	html: 0,
	css: 1,
	javascript: 2,
	accessibility: 3,
};

const SECTION_PANELS = {
	start: ['startPanel', 'topicSelectorPanel'],
	quiz: ['questionPanel', 'answersPanel'],
	score: ['scorecardMessagePanel', 'scorecardPanel'],
};

const ALL_PANELS = [
	'startPanel',
	'questionPanel',
	'scorecardMessagePanel',
	'topicSelectorPanel',
	'answersPanel',
	'scorecardPanel',
];

// ------ Helpers ------
const fetchData = async (url) => {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
	return response.json();
};

const shuffleArray = (array) => {
	const newArray = [...array];
	for (let i = newArray.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[newArray[i], newArray[j]] = [newArray[j], newArray[i]];
	}
	return newArray;
}

const getCurrentQuestionObj = (state) => {
	const quiz = state.quizData.quizzes?.[state.quizIndex];
	return quiz?.questions?.[state.currentQuestion - 1] ?? null;
};

// ------  State Management  ------
const initialState = {
	theme: isDarkOS ? 'dark' : 'light',
	quizData: {},
	quizTopic: '',
	quizIndex: 0,
	currentQuestion: 0,
	shuffledOptions: [],
	selectedAnswer: null,
	score: 0,
	quizSection: 'start',
}

const reduceState = (origState, action) => {
	switch (action.type) {
		case 'TOGGLE_THEME':
			return {
				...origState,
				theme: origState.theme === 'light' ? 'dark' : 'light',
			}

		case 'SET_QUIZ_DATA':
			return {
				...origState,
				quizData: action.value,
			}

		case 'TOPIC_SELECTION':
			const index = QUIZ_INDEX[action.value.toLowerCase()];
			const firstQuestion = origState.quizData.quizzes[index].questions[0];
			return {
				...origState,
				quizTopic: action.value,
				quizIndex: index,
				quizSection: 'quiz',
				currentQuestion: 1,
				score: 0,
				selectedAnswer: null,
				shuffledOptions: shuffleArray(firstQuestion.options),
			}

		case 'SUBMIT_ANSWER':
			const currentQuestion = getCurrentQuestionObj(origState);
			const isCorrect = action.value === currentQuestion?.answer;
			return {
				...origState,
				score: isCorrect ? origState.score + 1 : origState.score,
				selectedAnswer: action.value,
			}

		case 'CONTINUE':
			const nextQuestionNum = origState.currentQuestion + 1;
			const totalQuestions = origState.quizData.quizzes[origState.quizIndex].questions.length;
			if (nextQuestionNum > totalQuestions) {
				return {
					...origState,
					selectedAnswer: null,
					quizSection: 'score',
				}
			}
			const nextQuestion = origState.quizData.quizzes[origState.quizIndex].questions[nextQuestionNum - 1];
			return {
				...origState,
				selectedAnswer: null,
				currentQuestion: nextQuestionNum,
				shuffledOptions: shuffleArray(nextQuestion.options),
			}

		default:
return origState;
	}
}

// ------ View Model ------
const getViewModel = (state) => {
	const visiblePanels = SECTION_PANELS[state.quizSection] || null;
	const currentQuestionObj = state.quizSection === 'quiz' ? getCurrentQuestionObj(state) : null;

	let result = null;
	if (state.quizSection === 'quiz' && state.selectedAnswer) {
		result = {
			isCorrect: state.selectedAnswer === currentQuestionObj.answer,
			selectedText: state.selectedAnswer,
			correctText: currentQuestionObj.answer,
		}
	}

	return {
		theme: state.theme,
		quizTopic: state.quizTopic,
		questionNumber: state.currentQuestion,
		totalQuestions: state.quizSection === 'quiz'
			? state.quizData.quizzes[state.quizIndex].questions.length
			: 10,
		questionText: currentQuestionObj?.question ?? '',
		answers: state.shuffledOptions,
		result,
		visiblePanels,
		score: state.quizSection === 'score' ? state.score : undefined,
	}
}

// ------  DOM Manipulation  ------
const dom = {
	root: document.documentElement,
	themeSwitch: document.getElementById('theme-switch'),
	topicOptions: document.querySelectorAll('button.option'),
	topicLabels: document.querySelectorAll('.topic-label'),
	startPanel: document.querySelector('.start-page'),
	questionPanel: document.querySelector('.question'),
	questionNumber: document.querySelector('.current-question-number'),
	questionText: document.querySelector('.question-text'),
	questionMeter: document.querySelector('.question-count-bar'),
	scorecardMessagePanel: document.querySelector('.scorecard-message'),
	topicSelectorPanel: document.querySelector('.topic-selector'),
	answersPanel: document.querySelector('.answers'),
	answerOptions: document.querySelectorAll('label.option'),
	submitButton: document.querySelector('.answers button[type="submit"]'),
	scorecardPanel: document.querySelector('.scorecard'),
	scoreValue: document.querySelector('.score-value'),
	playAgainButton: document.querySelector('.scorecard button[type="submit"]'),
}



const updateDOM = (viewModel) => {
	dom.root.dataset.theme = viewModel.theme;
	dom.themeSwitch.checked = viewModel.theme === 'dark';
	localStorage.setItem('theme', viewModel.theme);

	// Setting topic labels on start panel
	for (const label of dom.topicLabels) {
		label.dataset.topic = viewModel.quizTopic.toLowerCase();
		label.querySelector('.topic-name').textContent = viewModel.quizTopic;
	}

	// Setting panel visibility
	for (const panel of ALL_PANELS) {
		const hidden = !viewModel.visiblePanels.includes(panel);
		dom[panel].classList.toggle('hidden', hidden);
	}

	// Question tracking
	if (viewModel.questionNumber > 0) {
		const meterPercent = (viewModel.questionNumber - 1) / viewModel.totalQuestions * 100;
		dom.questionMeter.style.width = `${meterPercent}%`;
		dom.questionNumber.textContent = viewModel.questionNumber;
	}

	if (viewModel.questionText) {
		dom.questionText.textContent = viewModel.questionText;
	}

	// Answers and correct states
	dom.answerOptions.forEach((option, idx) => {
		const optionText = viewModel.answers[idx];
		const radio = option.querySelector('input[type="radio"]');
		option.querySelector('.option-text').textContent = optionText;

		option.classList.remove('correct', 'incorrect', 'correct-answer');
		radio.checked = viewModel.result?.selectedText === optionText;

		if (viewModel.result) {
			if (optionText === viewModel.result.selectedText) {
				option.classList.add(viewModel.result.isCorrect ? 'correct' : 'incorrect');
			} else if (optionText === viewModel.result.correctText && !viewModel.result.isCorrect) {
				option.classList.add('correct-answer');
			}
		}
	});

	// Submit button text
	dom.submitButton.textContent = viewModel.result ? 'Continue' : 'Submit Answer';

	// Score value text
	if (viewModel.score !== undefined) {
		dom.scoreValue.textContent = viewModel.score
	}
}

// ------  Event Listeners and Dispatcher  ------
let currentState = initialState;

const dispatch = (action) => {
	currentState = reduceState(currentState, action);
	const viewModel = getViewModel(currentState);
	updateDOM(viewModel);
}

fetchData('./assets/data.json')
	.then((data) => dispatch({ type: 'SET_QUIZ_DATA', value: data }))
	.catch((error) => console.error('Failed to load quiz data:', error));

dom.themeSwitch.addEventListener('change', () => {
	dispatch({ type: 'TOGGLE_THEME' })
});

for (const button of dom.topicOptions) {
	button.addEventListener('click', (e) => {
		e.preventDefault();
		const topic = button.querySelector('.option-text').textContent;
		dispatch({ type: 'TOPIC_SELECTION', value: topic });
	});
}

dom.submitButton.addEventListener('click', (e) => {
	e.preventDefault();

	if (currentState.selectedAnswer) {
		dispatch({ type: 'CONTINUE' });
		return;
	}
	const checkedOption = [...dom.answerOptions].find(
		(label) => label.querySelector('input[type="radio"]').checked
	);

	if (!checkedOption) {
		dispatch({ type: 'EMPTY_SUBMISSION' });
		return;
	}

	const selectedText = checkedOption.querySelector('.option-text').textContent;
	dispatch({ type: 'SUBMIT_ANSWER', value: selectedText });
})


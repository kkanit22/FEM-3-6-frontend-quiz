
const quizIndex = {
	html: 0,
	css: 1,
	javascript: 2,
	accessibility: 3,
}

async function fetchData(url) {
	const response = await fetch(url);
	const data = await response.json();
	return data;
}

const shuffleArray = (array) => {
	for (let i = array.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[array[i], array[j]] = [array[j], array[i]];
	}
	return array;
}

// ------  State Management  ------
const initialState = {
	theme: isDarkOS ? 'dark' : 'light',
	quizData: {},
	quizTopic: '',
	quizIndex: 0,
	currentQuestion: '',
	score: 0,
	quizSection: 'start',
}

async function reduceState(origState, action) {
	switch (action.type) {
		case 'TOGGLE_THEME':
			return {
				...origState,
				theme: origState.theme === 'light' ? 'dark' : 'light',
			}
		case 'GET_QUIZ_DATA':
			const data = await fetchData('./assets/data.json').then((data) => data);
			return {
				...origState,
				quizData: data,
			}
		case 'TOPIC_SELECTION':
			return {
				...origState,
				quizTopic: action.value,
				quizIndex: quizIndex[action.value.toLowerCase()],
				quizSection: 'quiz',
				currentQuestion: 1,
				panels: {
					startPanel: 'hidden',
					questionPanel: '',
					scorecardMessagePanel: 'hidden',
					topicSelectorPanel: 'hidden',
					answersPanel: '',
					scorecardPanel: 'hidden'
				}
			}
		case 'SUBMIT_ANSWER':
			let score = origState.score;
			const selectedAnswer = [...dom.answerOptions].find(label => label.querySelector('input[type="radio"]').checked);
			if (selectedAnswer.querySelector('.option-text').textContent === action.value) score += 1;
			return {
				...origState,
				score: score,
				selectedAnswer: selectedAnswer,
			}
		case 'CONTINUE':
			return {
				...origState,
				selectedAnswer: '',
				currentQuestion: ++origState.currentQuestion,
			}
		default:
			return origState;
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
}

const getViewModel = (state) => {
	let question, answer, answersArray, result, hiddenPanels;
	if (state.quizSection === 'start') {
		hiddenPanels = {
			startPanel: '', questionPanel: 'hidden',
			scorecardMessagePanel: 'hidden', topicSelectorPanel: '',
			answersPanel: 'hidden', scorecardPanel: 'hidden'
		};
		question = '';
		answersArray = [];
		answer = '';
	}
	if (state.quizSection === 'quiz') {
		hiddenPanels = {
			startPanel: 'hidden', questionPanel: '',
			scorecardMessagePanel: 'hidden', topicSelectorPanel: 'hidden',
			answersPanel: '', scorecardPanel: 'hidden'
		};
		const index = quizIndex[state.quizTopic.toLowerCase()];
		const questions = state.quizData.quizzes[index].questions;
		question = questions[state.currentQuestion - 1].question;
		answersArray = questions[state.currentQuestion - 1].options;
		answer = questions[state.currentQuestion - 1].answer;
		result = undefined;
		if (!!state.selectedAnswer) {
			if (state.selectedAnswer.querySelector('.option-text').textContent === answer) {
				result = {
					correct: true,
					selectedAnswer: state.selectedAnswer,
				}
			} else {
				result = {
					correct: false,
					selectedAnswer: state.selectedAnswer,
					correctAnswer: [...dom.answerOptions].find(label => label.querySelector('.option-text').textContent === answer),
				}
			}
		} else shuffleArray(answersArray);
	}
	if (state.quizSection === 'score') {
		hiddenPanels = {
			startPanel: 'hidden', questionPanel: 'hidden',
			scorecardMessagePanel: '', topicSelectorPanel: 'hidden',
			answersPanel: 'hidden', scorecardPanel: ''
		};
		question = '';
		answersArray = [];
		answer = '';
	}
	return {
		theme: state.theme,
		quizTopic: state.quizTopic,
		questionNumber: state.currentQuestion,
		questionText: question,
		answers: answersArray,
		result: result,
		panels: hiddenPanels,
	}
}

const updateDOM = (viewModel) => {
	dom.root.dataset.theme = viewModel.theme;
	localStorage.setItem('theme', viewModel.theme);
	for (const label of dom.topicLabels) {
		label.dataset.topic = !!viewModel.quizTopic ? viewModel.quizTopic.toLowerCase() : '';
		label.querySelector('.topic-name').textContent = viewModel.quizTopic;
	}
	if (!!viewModel.questionNumber) {
		const meterPercent = (viewModel.questionNumber - 1) * 10;
		dom.questionMeter.style.width = `${meterPercent}%`;
	}
	if (!!viewModel.questionText) {
		dom.questionNumber.textContent = viewModel.questionNumber;
		dom.questionText.textContent = viewModel.questionText;
		for (const [idx, answer] of dom.answerOptions.entries()) {
			answer.querySelector('.option-text').textContent = viewModel.answers[idx];
		}
	}
	if (!!viewModel.result) {
		if (viewModel.result.correct) {
			viewModel.result.selectedAnswer.classList.add('correct');
		} else {
			viewModel.result.selectedAnswer.classList.add('incorrect');
			viewModel.result.correctAnswer.classList.add('correct-answer');
		}
		dom.submitButton.textContent = 'Continue';
	} else {
		for (const answer of dom.answerOptions) {
			answer.classList.remove('correct', 'incorrect', 'correct-answer');
		}
		dom.submitButton.textContent = 'Submit Answer';
	}
	for (const [key, value] of Object.entries(viewModel.panels)) {
		dom[key].classList.contains('hidden') && value === 'hidden'
			? null
			: value === 'hidden'
				? dom[key].classList.add('hidden')
				: dom[key].classList.remove('hidden');
	}
}

// ------  Event Listeners and Dispatcher  ------
let currentState = initialState;
async function dispatch(action) {
	currentState = await reduceState(currentState, action);
	const viewModel = getViewModel(currentState);
	updateDOM(viewModel);
}

dispatch({ type: 'GET_QUIZ_DATA' });

dom.themeSwitch.addEventListener('change', () => dispatch({ type: 'TOGGLE_THEME' }));
for (const button of dom.topicOptions) {
	button.addEventListener('click', function (e) {
		e.preventDefault();
		dispatch({ type: 'TOPIC_SELECTION', value: this.querySelector('.option-text').textContent });
	});
}
dom.submitButton.addEventListener('click', (e) => {
	e.preventDefault();
	e.target.textContent === 'Submit Answer'
		? dispatch({
			type: 'SUBMIT_ANSWER',
			value: currentState.quizData.quizzes[currentState.quizIndex].questions[currentState.currentQuestion - 1].answer
		})
		: dispatch({ type: 'CONTINUE' });
})

dom.themeSwitch.checked = dom.root.dataset.theme === 'dark' ? true : false;
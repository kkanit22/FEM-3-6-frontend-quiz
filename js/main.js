





// ------  State Management  ------
const initialState = {
	theme: isDarkOS ? 'dark' : 'light',
}

const reduceState = (origState, action) => {
	switch (action.type) {
		case 'TOGGLE_THEME':
			return {
				...origState, 
				theme: origState.theme === 'light' ? 'dark' : 'light',
			}
		default:
			return origState;

	}
}

// ------  DOM Manipulation  ------
const dom = {
	root: document.documentElement,
	themeSwitch: document.getElementById('theme-switch'),
}

const getViewModel = (state) => {
	return {
		theme: state.theme,
	}
}

const updateDOM = (viewModel) => {
	dom.root.dataset.theme = viewModel.theme;
	localStorage.setItem('theme', viewModel.theme);
}

// ------  Event Listeners and Dispatcher  ------
let currentState = initialState;
const dispatch = (action) => {
	currentState = reduceState(currentState, action);
	const viewModel = getViewModel(currentState);
	updateDOM(viewModel);
}

dom.themeSwitch.addEventListener('change', () => dispatch({ type: 'TOGGLE_THEME' }));


dom.themeSwitch.checked = dom.root.dataset.theme === 'dark' ? true : false;
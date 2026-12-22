import { of } from 'rxjs';
import { loadSettingsFailure, loadSettingsSuccess, saveSettings } from 'src/app/store/actions/settings.actions';
import { SettingsPageComponent } from './settings-page.component';

describe('SettingsPageComponent', () => {
	function create(action: any) {
		const store = { select: () => of(false), dispatch: jasmine.createSpy('dispatch') };
		const component = new SettingsPageComponent(store as any, of(action) as any);
		component.ngOnInit();
		store.dispatch.calls.reset();
		return { component, store };
	}

	it('shows the saved percent and saves a new one typed with a comma', () => {
		const { component, store } = create(loadSettingsSuccess({ marginPercent: 2.5 }));
		expect(component.percentText).toBe('2,5');
		component.percentText = '7,25';
		component.submit();
		expect(store.dispatch).toHaveBeenCalledOnceWith(saveSettings({ marginPercent: 7.25 }));
	});

	it('does not save a percent outside 0-100 or text', () => {
		const { component, store } = create(loadSettingsSuccess({ marginPercent: 0 }));
		['', 'x', '-1', '100,1'].forEach((text) => {
			component.percentText = text;
			component.submit();
		});
		expect(store.dispatch).not.toHaveBeenCalled();
	});

	it('blocks the form when the settings could not be read', () => {
		const { component } = create(loadSettingsFailure({ error: 'denied' }));
		expect(component.loaded).toBeFalse();
		expect(component.message?.color).toBe('warning');
	});
});

import { ConfirmationModalComponent } from './confirmation-modal.component';

describe('ConfirmationModalComponent', () => {
	it('confirms for the active item and closes', () => {
		const toggleModal = jasmine.createSpy('toggleModal');
		const component = new ConfirmationModalComponent({ toggleModal } as any);
		const confirmed: unknown[] = [];
		component.confirmationFn.subscribe((id) => confirmed.push(id));
		component.activeItemId = '7';

		component.confirmationFunction();
		expect(confirmed).toEqual(['7']);
		expect(toggleModal).toHaveBeenCalledOnceWith('confirmationModal');
	});
});

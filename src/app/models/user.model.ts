export default interface IUser {
	email: string;
	password?: string;
	name: string;
	phone: string;
	docsOnly?: boolean;
	/** Percent subtracted from the client freight when the margin is calculated. */
	marginPercent?: number;
}

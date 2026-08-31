import type { SourceLocation } from 'graphql';

export interface FormattedError {
	message: string;
	locations?: readonly SourceLocation[];
	path?: readonly (string | number)[];
	extensions: {
		code: string;
	};
}

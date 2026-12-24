import metadata from '../includes/blocks/experience/block.json';

const { blocks, blockEditor, components, element, i18n } = window.wp;
const { createElement: el } = element;
const { __ } = i18n;

function Edit( { attributes, setAttributes } ) {
	const blockProps = blockEditor.useBlockProps();
	const published = Array.isArray( window.wpexPublishedExperiences )
		? window.wpexPublishedExperiences
		: [];
	const selected = attributes.experienceId || 0;
	const available = published.some( ( item ) => item.id === selected );
	const options = [
		{
			label: __( 'Select a published Experience', 'wp-experiences' ),
			value: '0',
		},
		...published.map( ( item ) => ( {
			label: item.title,
			value: String( item.id ),
		} ) ),
	];

	if ( selected && ! available ) {
		options.push( {
			label: __( 'Unavailable Experience', 'wp-experiences' ),
			value: String( selected ),
		} );
	}

	return el(
		'div',
		blockProps,
		el(
			components.Placeholder,
			{
				icon: 'layout',
				label: __( 'Experience', 'wp-experiences' ),
				instructions: published.length
					? __(
							'Choose a published Experience. It will be interactive on the public page.',
							'wp-experiences'
					  )
					: __(
							'No Experiences have been published yet.',
							'wp-experiences'
					  ),
			},
			el( components.SelectControl, {
				label: __( 'Published Experience', 'wp-experiences' ),
				value: String( selected ),
				options,
				onChange: ( value ) =>
					setAttributes( { experienceId: Number( value ) } ),
			} )
		)
	);
}

blocks.registerBlockType( metadata.name, {
	...metadata,
	title: __( 'Experience', 'wp-experiences' ),
	description: __(
		'Insert a published interactive Experience.',
		'wp-experiences'
	),
	edit: Edit,
	save: () => null,
} );

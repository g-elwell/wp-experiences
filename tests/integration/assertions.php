<?php
/**
 * Shared integration assertion helper.
 *
 * @package WPExperiences
 */

namespace WPExperiences\Tests;

/**
 * Assert a behaviour.
 *
 * @param bool   $condition Assertion result.
 * @param string $message   Contract description.
 * @throws \RuntimeException When an assertion fails.
 * @return void
 */
function check( bool $condition, string $message ): void {
	if ( ! $condition ) {
		throw new \RuntimeException( esc_html( $message ) );
	}
}

"""${message}

Revision ID: ${up_revision}
Revises: ${down_revision | comma,n}
Create Date: ${create_date}

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
${imports if imports else ""}

# revision identifiers, used by Alembic.
revision: str = ${repr(up_revision)}
down_revision: Union[str, Sequence[str], None] = ${repr(down_revision)}
branch_labels: Union[str, Sequence[str], None] = ${repr(branch_labels)}
depends_on: Union[str, Sequence[str], None] = ${repr(depends_on)}


def upgrade() -> None:
    """
    Apply the migration.
    
    This function is called when you run: alembic upgrade head
    It should contain all the operations needed to upgrade the database
    to this version.
    
    Common operations:
    - op.create_table() - Create a new table
    - op.add_column() - Add a column to existing table
    - op.drop_column() - Remove a column
    - op.alter_column() - Modify a column
    - op.create_index() - Create an index
    - op.execute() - Run raw SQL
    
    Example:
        op.create_table(
            'users',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('email', sa.String(), nullable=False),
            sa.PrimaryKeyConstraint('id')
        )
    """
    ${upgrades if upgrades else "pass"}


def downgrade() -> None:
    """
    Revert the migration.
    
    This function is called when you run: alembic downgrade -1
    It should undo everything that upgrade() did.
    
    This allows you to roll back if the migration causes problems.
    
    IMPORTANT: downgrade() should be the exact opposite of upgrade()
    If upgrade() creates a table, downgrade() should drop it.
    If upgrade() adds a column, downgrade() should remove it.
    
    Example:
        op.drop_table('users')
    """
    ${downgrades if downgrades else "pass"}

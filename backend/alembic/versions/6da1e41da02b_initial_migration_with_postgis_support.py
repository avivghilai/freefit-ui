"""Initial migration with PostGIS support

Revision ID: 6da1e41da02b
Revises: 
Create Date: 2025-11-16 16:28:19.255759

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geography


# revision identifiers, used by Alembic.
revision: str = '6da1e41da02b'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Enable PostGIS extensions
    op.execute('CREATE EXTENSION IF NOT EXISTS postgis;')
    op.execute('CREATE EXTENSION IF NOT EXISTS postgis_topology;')
    
    # Create areas table
    op.create_table(
        'areas',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('latitude', sa.Float(), nullable=True),
        sa.Column('longitude', sa.Float(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_areas_id'), 'areas', ['id'], unique=False)
    op.create_index(op.f('ix_areas_name'), 'areas', ['name'], unique=False)
    
    # Create categories table
    op.create_table(
        'categories',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('slug', sa.String(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug')
    )
    op.create_index(op.f('ix_categories_id'), 'categories', ['id'], unique=False)
    op.create_index(op.f('ix_categories_slug'), 'categories', ['slug'], unique=True)
    
    # Create gyms table
    op.create_table(
        'gyms',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('record_id', sa.Integer(), nullable=True),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('en_name', sa.String(), nullable=True),
        sa.Column('area_id', sa.Integer(), nullable=True),
        sa.Column('address', sa.String(), nullable=True),
        sa.Column('phone', sa.String(), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=False),
        sa.Column('longitude', sa.Float(), nullable=False),
        sa.Column('geom', Geography(geometry_type='POINT', srid=4326), nullable=True),
        sa.Column('price', sa.Float(), nullable=True),
        sa.Column('is_limited_to_companies', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('terminal_id', sa.BigInteger(), nullable=True),
        sa.Column('bin_type', sa.Integer(), nullable=True),
        sa.Column('mob_club_logo_path', sa.String(), nullable=True),
        sa.Column('max_distance_from_club', sa.Integer(), nullable=True),
        sa.Column('order_cancellation_time', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('pre_order_allow_time', sa.Integer(), nullable=False, server_default='48'),
        sa.Column('is_order_cancellation_allowed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_studio', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_studio_rbox', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_studio_fizikal', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_studio_boostapp', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_studio_leap', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_ignore_distance_to_club', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_venue_club', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_class_schedule', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('club_type_id', sa.Integer(), nullable=True),
        sa.Column('club_type_name', sa.String(), nullable=True),
        sa.Column('is_minor_allowed', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('is_limit_to_recharge_cards', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['area_id'], ['areas.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('record_id')
    )
    op.create_index(op.f('ix_gyms_id'), 'gyms', ['id'], unique=False)
    op.create_index(op.f('ix_gyms_name'), 'gyms', ['name'], unique=False)
    op.create_index(op.f('ix_gyms_area_id'), 'gyms', ['area_id'], unique=False)
    op.create_index(op.f('ix_gyms_record_id'), 'gyms', ['record_id'], unique=True)
    # Create GIST index on geom column for spatial queries
    op.execute('CREATE INDEX IF NOT EXISTS idx_gyms_geom ON gyms USING GIST (geom);')
    
    # Create gym_categories table (many-to-many)
    op.create_table(
        'gym_categories',
        sa.Column('gym_id', sa.Integer(), nullable=False),
        sa.Column('category_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['category_id'], ['categories.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['gym_id'], ['gyms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('gym_id', 'category_id')
    )
    op.create_index(op.f('ix_gym_categories_category_id'), 'gym_categories', ['category_id'], unique=False)
    
    # Create club_coordinates table
    op.create_table(
        'club_coordinates',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('gym_id', sa.Integer(), nullable=False),
        sa.Column('latitude', sa.Float(), nullable=False),
        sa.Column('longitude', sa.Float(), nullable=False),
        sa.Column('is_main', sa.Boolean(), nullable=False, server_default='false'),
        sa.ForeignKeyConstraint(['gym_id'], ['gyms.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_club_coordinates_id'), 'club_coordinates', ['id'], unique=False)
    op.create_index(op.f('ix_club_coordinates_gym_id'), 'club_coordinates', ['gym_id'], unique=False)


def downgrade() -> None:
    # Drop tables in reverse order
    op.drop_index(op.f('ix_club_coordinates_gym_id'), table_name='club_coordinates')
    op.drop_index(op.f('ix_club_coordinates_id'), table_name='club_coordinates')
    op.drop_table('club_coordinates')
    
    op.drop_index(op.f('ix_gym_categories_category_id'), table_name='gym_categories')
    op.drop_table('gym_categories')
    
    op.execute('DROP INDEX IF EXISTS idx_gyms_geom;')
    op.drop_index(op.f('ix_gyms_record_id'), table_name='gyms')
    op.drop_index(op.f('ix_gyms_area_id'), table_name='gyms')
    op.drop_index(op.f('ix_gyms_name'), table_name='gyms')
    op.drop_index(op.f('ix_gyms_id'), table_name='gyms')
    op.drop_table('gyms')
    
    op.drop_index(op.f('ix_categories_slug'), table_name='categories')
    op.drop_index(op.f('ix_categories_id'), table_name='categories')
    op.drop_table('categories')
    
    op.drop_index(op.f('ix_areas_name'), table_name='areas')
    op.drop_index(op.f('ix_areas_id'), table_name='areas')
    op.drop_table('areas')
    
    # Drop PostGIS extensions
    op.execute('DROP EXTENSION IF EXISTS postgis_topology;')
    op.execute('DROP EXTENSION IF EXISTS postgis;')


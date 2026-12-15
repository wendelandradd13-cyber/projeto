using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScoobyShop.Api.Migrations
{
    /// <inheritdoc />
    public partial class PasswordRecovery : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ResetExpires",
                table: "Accounts",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ResetTokenHash",
                table: "Accounts",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TokenVersion",
                table: "Accounts",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ResetExpires",
                table: "Accounts");

            migrationBuilder.DropColumn(
                name: "ResetTokenHash",
                table: "Accounts");

            migrationBuilder.DropColumn(
                name: "TokenVersion",
                table: "Accounts");
        }
    }
}
